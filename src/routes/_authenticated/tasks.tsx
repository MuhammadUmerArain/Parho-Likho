import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { getStudyPlan, generateStudyPlan } from "@/lib/study-plan.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Trash2, Plus, RefreshCw, Loader2, CalendarClock, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { format, isPast, isToday, isTomorrow, parseISO, startOfDay, addDays } from "date-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "Tasks \u2014 Parho Likho" }, { name: "description", content: "Manage your study tasks and reminders." }, { property: "og:title", content: "Tasks \u2014 Parho Likho" }, { property: "og:description", content: "Manage your study tasks and reminders." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: TasksPage,
});

type Task = {
  id: string;
  user_id: string;
  title: string;
  done: boolean;
  due_at: string | null;
  created_at: string;
  source: string;
  plan_generated_at: string | null;
  plan_day_index: number | null;
};

function TasksPage() {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const getPlan = useServerFn(getStudyPlan);
  const generate = useServerFn(generateStudyPlan);
  const [newTitle, setNewTitle] = useState("");
  const [newDue, setNewDue] = useState("");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("done", { ascending: true })
        .order("due_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Task[];
    },
  });

  const { data: plan } = useQuery({ queryKey: ["study-plan"], queryFn: () => getPlan() });

  const syncMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      let currentPlan = plan;
      if (!currentPlan) {
        currentPlan = await generate({ data: {} });
        qc.setQueryData(["study-plan"], currentPlan);
      }
      if (!currentPlan) throw new Error("No study plan available");

      const genAt = currentPlan.generated_at;
      // Remove previously synced plan tasks from other generations
      await supabase
        .from("tasks")
        .delete()
        .eq("user_id", user.id)
        .eq("source", "study_plan")
        .neq("plan_generated_at", genAt);

      // Skip tasks already present from this generation
      const { data: existing } = await supabase
        .from("tasks")
        .select("plan_day_index, title")
        .eq("user_id", user.id)
        .eq("source", "study_plan")
        .eq("plan_generated_at", genAt);
      const existingSet = new Set((existing ?? []).map((e) => `${e.plan_day_index}::${e.title}`));

      const startDate = startOfDay(new Date());
      const rows: Array<{
        user_id: string;
        title: string;
        due_at: string;
        source: string;
        plan_generated_at: string;
        plan_day_index: number;
      }> = [];
      currentPlan.days.forEach((d, dayIdx) => {
        const due = addDays(startDate, dayIdx);
        due.setHours(20, 0, 0, 0);
        d.tasks.forEach((t) => {
          const key = `${dayIdx}::${t}`;
          if (!existingSet.has(key)) {
            rows.push({
              user_id: user.id,
              title: t,
              due_at: due.toISOString(),
              source: "study_plan",
              plan_generated_at: genAt,
              plan_day_index: dayIdx,
            });
          }
        });
      });

      if (rows.length) {
        const { error } = await supabase.from("tasks").insert(rows);
        if (error) throw error;
      }
      return rows.length;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success(n > 0 ? `Added ${n} reminders from your study plan` : "Reminders already up to date");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      if (!newTitle.trim()) throw new Error("Title is required");
      const { error } = await supabase.from("tasks").insert({
        user_id: user.id,
        title: newTitle.trim(),
        due_at: newDue ? new Date(newDue).toISOString() : null,
        source: "manual",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewTitle("");
      setNewDue("");
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from("tasks").update({ done }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });

  const grouped = useMemo(() => {
    const overdue: Task[] = [];
    const today: Task[] = [];
    const tomorrow: Task[] = [];
    const upcoming: Task[] = [];
    const someday: Task[] = [];
    const done: Task[] = [];
    tasks.forEach((t) => {
      if (t.done) return done.push(t);
      if (!t.due_at) return someday.push(t);
      const d = parseISO(t.due_at);
      if (isToday(d)) return today.push(t);
      if (isTomorrow(d)) return tomorrow.push(t);
      if (isPast(d)) return overdue.push(t);
      upcoming.push(t);
    });
    return { overdue, today, tomorrow, upcoming, someday, done };
  }, [tasks]);

  const openCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - openCount;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Tasks & Reminders</h1>
          <p className="text-muted-foreground text-sm">
            {openCount} open · {doneCount} done. Sync your study plan to get daily reminders.
          </p>
        </div>
        <Button onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending}>
          {syncMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : plan ? (
            <RefreshCw className="h-4 w-4 mr-2" />
          ) : (
            <Sparkles className="h-4 w-4 mr-2" />
          )}
          {plan ? "Sync study plan" : "Generate & sync plan"}
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add a task
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col sm:flex-row gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
          >
            <Input
              placeholder="e.g. Review Physics chapter 5"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="flex-1"
            />
            <Input
              type="datetime-local"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              className="sm:w-56"
            />
            <Button type="submit" disabled={addMutation.isPending || !newTitle.trim()}>
              Add
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">Loading…</CardContent></Card>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <ListChecks className="h-10 w-10 mx-auto text-primary" />
            <p className="text-muted-foreground">
              No tasks yet. Sync your study plan or add one above to build your queue.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Section title="Overdue" tone="danger" tasks={grouped.overdue} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
          <Section title="Today" tone="primary" tasks={grouped.today} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
          <Section title="Tomorrow" tasks={grouped.tomorrow} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
          <Section title="Upcoming" tasks={grouped.upcoming} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
          <Section title="No due date" tasks={grouped.someday} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
          <Section title="Completed" tone="muted" tasks={grouped.done} onToggle={toggleMutation.mutate} onDelete={deleteMutation.mutate} />
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  tone,
  tasks,
  onToggle,
  onDelete,
}: {
  title: string;
  tone?: "danger" | "primary" | "muted";
  tasks: Task[];
  onToggle: (v: { id: string; done: boolean }) => void;
  onDelete: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h2
          className={cn(
            "text-sm font-semibold uppercase tracking-wide",
            tone === "danger" && "text-red-600 dark:text-red-400",
            tone === "primary" && "text-primary",
            tone === "muted" && "text-muted-foreground",
          )}
        >
          {title}
        </h2>
        <Badge variant="secondary">{tasks.length}</Badge>
      </div>
      <Card>
        <CardContent className="p-2 divide-y">
          {tasks.map((t) => (
            <div key={t.id} className="flex items-start gap-3 py-2 px-2">
              <Checkbox
                checked={t.done}
                onCheckedChange={(v) => onToggle({ id: t.id, done: !!v })}
                className="mt-1"
              />
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm", t.done && "line-through text-muted-foreground")}>{t.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {t.due_at && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {format(parseISO(t.due_at), "EEE, MMM d · p")}
                    </span>
                  )}
                  {t.source === "study_plan" && (
                    <Badge variant="outline" className="text-[10px] py-0 h-4">
                      <Sparkles className="h-2.5 w-2.5 mr-1" />Study plan
                    </Badge>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(t.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
