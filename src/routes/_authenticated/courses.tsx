import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BookOpen, CheckCircle2, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EXAMS, SUBJECTS, LEVELS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/courses")({
  head: () => ({ meta: [{ title: "Courses — Parho Likho" }] }),
  component: BrowseCoursesPage,
});

const ANY = "__any__";

function BrowseCoursesPage() {
  const { data: user } = useCurrentUser();
  const isTeacher = useIsTeacher();
  const qc = useQueryClient();

  const [q, setQ] = useState("");
  const [exam, setExam] = useState<string>(ANY);
  const [subject, setSubject] = useState<string>(ANY);
  const [level, setLevel] = useState<string>(ANY);

  const { data: courses, isLoading } = useQuery({
    queryKey: ["published-courses", exam, subject, level],
    queryFn: async () => {
      let query = supabase.from("courses").select("*").eq("published", true);
      if (exam !== ANY) query = query.eq("exam", exam);
      if (subject !== ANY) query = query.eq("subject", subject);
      if (level !== ANY) query = query.eq("level", level);
      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: enrollments } = useQuery({
    queryKey: ["my-enrollments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("*").eq("student_id", user!.id);
      if (error) throw error;
      return data;
    },
  });

  const enrolledIds = new Set((enrollments ?? []).map((e) => e.course_id));

  const enroll = useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase.from("enrollments").insert({ student_id: user!.id, course_id: courseId });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Enrolled"); qc.invalidateQueries({ queryKey: ["my-enrollments"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return courses ?? [];
    return (courses ?? []).filter((c) =>
      c.title.toLowerCase().includes(needle) ||
      (c.description ?? "").toLowerCase().includes(needle),
    );
  }, [courses, q]);

  const hasFilters = q || exam !== ANY || subject !== ANY || level !== ANY;
  const reset = () => { setQ(""); setExam(ANY); setSubject(ANY); setLevel(ANY); };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Courses</h1>
        <p className="text-sm text-muted-foreground">Browse published courses and enroll to start learning.</p>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses…" className="pl-9" />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Select value={exam} onValueChange={setExam}>
              <SelectTrigger><SelectValue placeholder="Exam" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All exams</SelectItem>
                {EXAMS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All subjects</SelectItem>
                {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All levels</SelectItem>
                {LEVELS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {hasFilters && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{filtered.length} {filtered.length === 1 ? "result" : "results"}</span>
              <Button variant="ghost" size="sm" onClick={reset}><X className="size-3.5" /> Clear filters</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !filtered.length ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">{hasFilters ? "No courses match your filters." : "No published courses yet."}</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const enrolled = enrolledIds.has(c.id);
            return (
              <Card key={c.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">{c.title}</CardTitle>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {c.subject && <Badge variant="outline">{c.subject}</Badge>}
                    {c.exam && <Badge variant="outline">{c.exam}</Badge>}
                    {c.level && <Badge variant="secondary">{c.level}</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{c.description ?? "No description"}</p>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to="/courses/$courseId" params={{ courseId: c.id }}>View</Link>
                    </Button>
                    {isTeacher ? null : enrolled ? (
                      <Button size="sm" variant="secondary" disabled className="flex-1"><CheckCircle2 className="size-4" /> Enrolled</Button>
                    ) : (
                      <Button size="sm" className="flex-1" disabled={enroll.isPending} onClick={() => enroll.mutate(c.id)}>Enroll</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
