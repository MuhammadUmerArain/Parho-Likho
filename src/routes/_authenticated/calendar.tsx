import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { CalendarIcon, Plus, Trash2, Clock, ExternalLink, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { format, isSameDay, parseISO, startOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { PUBLIC_EXAMS, type PublicExam } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Calendar \u2014 Parho Likho" }, { name: "description", content: "Track your study events and Pakistani exam dates." }, { property: "og:title", content: "Calendar \u2014 Parho Likho" }, { property: "og:description", content: "Track your study events and Pakistani exam dates." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CalendarPage,
});

type CEvent = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  kind: string;
  starts_at: string;
  ends_at: string | null;
};

type DisplayEvent = CEvent & {
  source: "user" | "public";
  exam?: string;
  url?: string;
};

const KINDS = [
  { value: "study", label: "Study" },
  { value: "exam", label: "Exam" },
  { value: "lecture", label: "Lecture" },
  { value: "deadline", label: "Deadline" },
  { value: "reminder", label: "Reminder" },
];

const KIND_COLORS: Record<string, string> = {
  study: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  exam: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  lecture: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  deadline: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  reminder: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  public_exam: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

function toLocalInputValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function CalendarPage() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CEvent | null>(null);

  const { data: userEvents = [], isLoading } = useQuery({
    queryKey: ["calendar-events", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CEvent[];
    },
  });

  const publicExamEvents = useMemo<DisplayEvent[]>(
    () =>
      PUBLIC_EXAMS.map((p) => ({
        id: `public:${p.id}`,
        user_id: "public",
        title: p.title,
        description: p.description,
        kind: "public_exam",
        starts_at: new Date(p.starts_at).toISOString(),
        ends_at: p.ends_at ? new Date(p.ends_at).toISOString() : null,
        source: "public" as const,
        exam: p.exam,
        url: p.url,
      })),
    [],
  );

  const events = useMemo<DisplayEvent[]>(
    () =>
      [...userEvents.map((e) => ({ ...e, source: "user" as const })), ...publicExamEvents].sort(
        (a, b) => a.starts_at.localeCompare(b.starts_at),
      ),
    [userEvents, publicExamEvents],
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, DisplayEvent[]>();
    events.forEach((e) => {
      const key = format(parseISO(e.starts_at), "yyyy-MM-dd");
      map.set(key, [...(map.get(key) ?? []), e]);
    });
    return map;
  }, [events]);

  const eventDates = useMemo(() => Array.from(eventsByDay.keys()).map((k) => parseISO(k)), [eventsByDay]);
  const examDates = useMemo(
    () => publicExamEvents.map((e) => parseISO(e.starts_at)),
    [publicExamEvents],
  );

  const dayEvents = useMemo(() => {
    return events.filter((e) => isSameDay(parseISO(e.starts_at), selectedDate));
  }, [events, selectedDate]);

  const upcoming = useMemo(() => {
    const now = new Date();
    return events.filter((e) => parseISO(e.starts_at) >= now).slice(0, 6);
  }, [events]);

  const upcomingExams = useMemo(() => {
    const now = new Date();
    return publicExamEvents
      .filter((e) => parseISO(e.starts_at) >= now)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      .slice(0, 6);
  }, [publicExamEvents]);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("calendar_events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calendar-events", user?.id] });
      toast.success("Event deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (ev: DisplayEvent) => {
    if (ev.source === "public") return; // read-only
    setEditing(ev);
    setDialogOpen(true);
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Calendar</h1>
          <p className="text-muted-foreground text-sm">Track study sessions, exams, lectures, and deadlines.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" /> New event</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <Card>
          <CardContent className="p-3">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => d && setSelectedDate(startOfDay(d))}
              modifiers={{ hasEvent: eventDates, isExam: examDates }}
              modifiersClassNames={{
                hasEvent: "font-bold underline decoration-primary decoration-2 underline-offset-4",
                isExam: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
              }}
              className={cn("pointer-events-auto")}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" />
                {format(selectedDate, "EEEE, MMMM d, yyyy")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : dayEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No events on this day.</p>
              ) : (
                <div className="space-y-2">
                  {dayEvents.map((e) => (
                    <EventRow key={e.id} event={e} onEdit={() => openEdit(e)} onDelete={() => remove.mutate(e.id)} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {upcoming.length > 0 && (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-lg">Upcoming</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {upcoming.map((e) => (
                    <EventRow key={e.id} event={e} onEdit={() => openEdit(e)} onDelete={() => remove.mutate(e.id)} showDate />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {upcomingExams.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" /> Competitive exam schedule
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Typical dates for major admission tests. Confirm official dates on each board's website.
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {upcomingExams.map((e) => (
                    <EventRow key={e.id} event={e} onEdit={() => setSelectedDate(startOfDay(parseISO(e.starts_at)))} onDelete={() => {}} showDate />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <EventDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        userId={user.id}
        defaultDate={selectedDate}
        editing={editing}
      />
    </div>
  );
}

function EventRow({ event, onEdit, onDelete, showDate }: { event: DisplayEvent; onEdit: () => void; onDelete: () => void; showDate?: boolean }) {
  const start = parseISO(event.starts_at);
  const isPublic = event.source === "public";
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
      <button onClick={onEdit} className="flex-1 min-w-0 text-left">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={cn("text-xs", KIND_COLORS[event.kind] ?? "")}>
            {isPublic ? event.exam ?? "Exam" : event.kind}
          </Badge>
          <span className="font-medium truncate">{event.title}</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
          <Clock className="h-3 w-3" />
          {showDate ? format(start, "MMM d, yyyy") : format(start, "h:mm a")}
          {!isPublic && event.ends_at && ` – ${format(parseISO(event.ends_at), "h:mm a")}`}
        </div>
        {event.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.description}</p>}
      </button>
      {isPublic ? (
        event.url ? (
          <a href={event.url} target="_blank" rel="noreferrer" className="shrink-0">
            <Button variant="ghost" size="icon" asChild={false}><ExternalLink className="h-4 w-4" /></Button>
          </a>
        ) : null
      ) : (
        <Button variant="ghost" size="icon" onClick={onDelete} className="shrink-0">
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function EventDialog({
  open, onOpenChange, userId, defaultDate, editing,
}: {
  open: boolean; onOpenChange: (v: boolean) => void; userId: string; defaultDate: Date; editing: CEvent | null;
}) {
  const qc = useQueryClient();
  const initial = () => {
    if (editing) {
      return {
        title: editing.title,
        description: editing.description ?? "",
        kind: editing.kind,
        starts_at: toLocalInputValue(editing.starts_at),
        ends_at: editing.ends_at ? toLocalInputValue(editing.ends_at) : "",
      };
    }
    const d = new Date(defaultDate);
    d.setHours(9, 0, 0, 0);
    return { title: "", description: "", kind: "study", starts_at: toLocalInputValue(d.toISOString()), ends_at: "" };
  };

  const [form, setForm] = useState(initial);

  // reset when opening for a different event/date
  useMemo(() => {
    if (open) setForm(initial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id, defaultDate.toISOString()]);

  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) throw new Error("Title is required");
      if (!form.starts_at) throw new Error("Start time is required");
      const payload = {
        user_id: userId,
        title: form.title.trim(),
        description: form.description.trim() || null,
        kind: form.kind,
        starts_at: new Date(form.starts_at).toISOString(),
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      };
      if (editing) {
        const { error } = await supabase.from("calendar_events").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("calendar_events").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calendar-events", userId] });
      toast.success(editing ? "Event updated" : "Event added");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? "Edit event" : "New event"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Physics revision" />
          </div>
          <div>
            <Label>Type</Label>
            <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Starts</Label>
              <Input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
            </div>
            <div>
              <Label>Ends (optional)</Label>
              <Input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional details" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{editing ? "Save" : "Add event"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
