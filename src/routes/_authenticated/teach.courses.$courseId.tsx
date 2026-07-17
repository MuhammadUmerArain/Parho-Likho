import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SUBJECTS, EXAMS, LEVELS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/teach/courses/$courseId")({
  head: () => ({ meta: [{ title: "Edit Course — Parho Likho" }] }),
  component: EditCoursePage,
});

function EditCoursePage() {
  const { courseId } = Route.useParams();
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", courseId],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("*").eq("id", courseId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: modules } = useQuery({
    queryKey: ["course-modules", courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_modules")
        .select("*, course_lessons(*)")
        .eq("course_id", courseId)
        .order("position", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const updateCourse = useMutation({
    mutationFn: async (patch: Partial<{ title: string; description: string | null; subject: string | null; exam: string | null; level: string | null; published: boolean }>) => {
      const { error } = await supabase.from("courses").update(patch).eq("id", courseId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["course", courseId] }); toast.success("Saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteCourse = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("courses").delete().eq("id", courseId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Course deleted"); navigate({ to: "/teach/courses" }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const addModule = useMutation({
    mutationFn: async (title: string) => {
      const pos = (modules?.length ?? 0) + 1;
      const { error } = await supabase.from("course_modules").insert({ course_id: courseId, title, position: pos });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course-modules", courseId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteModule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_modules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course-modules", courseId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const addLesson = useMutation({
    mutationFn: async (v: { moduleId: string; title: string; content: string; video_url: string; position: number }) => {
      const { error } = await supabase.from("course_lessons").insert({
        module_id: v.moduleId, title: v.title, content: v.content || null,
        video_url: v.video_url || null, position: v.position,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course-modules", courseId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteLesson = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_lessons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course-modules", courseId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!course) return <Card className="p-6">Course not found.</Card>;
  if (course.teacher_id !== user?.id) return <Card className="p-6">You don't own this course.</Card>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm"><Link to="/teach/courses"><ArrowLeft className="size-4" /> Back</Link></Button>

      <Card>
        <CardHeader><CardTitle>Course details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5"><Label>Title</Label>
            <Input defaultValue={course.title} onBlur={(e) => e.target.value !== course.title && updateCourse.mutate({ title: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Subject</Label>
              <Select defaultValue={course.subject ?? undefined} onValueChange={(v) => updateCourse.mutate({ subject: v })}>
                <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                <SelectContent>{SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Exam</Label>
              <Select defaultValue={course.exam ?? undefined} onValueChange={(v) => updateCourse.mutate({ exam: v })}>
                <SelectTrigger><SelectValue placeholder="Exam" /></SelectTrigger>
                <SelectContent>{EXAMS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Level</Label>
              <Select defaultValue={course.level ?? undefined} onValueChange={(v) => updateCourse.mutate({ level: v })}>
                <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
                <SelectContent>{LEVELS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5"><Label>Description</Label>
            <Textarea rows={3} defaultValue={course.description ?? ""} onBlur={(e) => e.target.value !== (course.description ?? "") && updateCourse.mutate({ description: e.target.value || null })} />
          </div>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <div>
              <p className="font-medium text-sm">Published</p>
              <p className="text-xs text-muted-foreground">Students can discover and enroll when published.</p>
            </div>
            <Switch checked={course.published} onCheckedChange={(v) => updateCourse.mutate({ published: v })} />
          </div>
          <div className="pt-2">
            <Button variant="destructive" size="sm" onClick={() => { if (confirm("Delete this course?")) deleteCourse.mutate(); }}>
              <Trash2 className="size-4" /> Delete course
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Modules & lessons</CardTitle>
          <AddModuleButton onAdd={(t) => addModule.mutate(t)} />
        </CardHeader>
        <CardContent>
          {!modules?.length ? (
            <p className="text-sm text-muted-foreground">No modules yet. Add your first module above.</p>
          ) : (
            <Accordion type="multiple" className="w-full">
              {modules.map((m) => {
                const lessons = (m.course_lessons ?? []).slice().sort((a: { position: number }, b: { position: number }) => a.position - b.position);
                return (
                  <AccordionItem key={m.id} value={m.id}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">#{m.position}</span>
                        <span className="font-medium">{m.title}</span>
                        <span className="text-xs text-muted-foreground">({lessons.length} lessons)</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      {lessons.map((l: { id: string; title: string; content: string | null; video_url: string | null; position: number }) => (
                        <div key={l.id} className="flex items-start justify-between rounded-md border border-border p-3">
                          <div>
                            <p className="text-sm font-medium">{l.position}. {l.title}</p>
                            {l.video_url && <p className="text-xs text-muted-foreground truncate max-w-md">🎬 {l.video_url}</p>}
                            {l.content && <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{l.content}</p>}
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => deleteLesson.mutate(l.id)}><Trash2 className="size-4" /></Button>
                        </div>
                      ))}
                      <AddLessonForm onAdd={(v) => addLesson.mutate({ ...v, moduleId: m.id, position: lessons.length + 1 })} />
                      <Button variant="outline" size="sm" onClick={() => { if (confirm("Delete this module and all its lessons?")) deleteModule.mutate(m.id); }}>
                        <Trash2 className="size-4" /> Delete module
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AddModuleButton({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
  if (!open) return <Button size="sm" onClick={() => setOpen(true)}><Plus className="size-4" /> Add module</Button>;
  return (
    <div className="flex gap-2">
      <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Module title" className="w-56" />
      <Button size="sm" disabled={!title} onClick={() => { onAdd(title); setTitle(""); setOpen(false); }}>Add</Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </div>
  );
}

function AddLessonForm({ onAdd }: { onAdd: (v: { title: string; content: string; video_url: string }) => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [video_url, setVideoUrl] = useState("");
  return (
    <div className="rounded-md border border-dashed border-border p-3 space-y-2">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">Add lesson</p>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lesson title" />
      <Input value={video_url} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Video URL (optional)" />
      <Textarea rows={2} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Lesson notes (optional)" />
      <Button size="sm" disabled={!title} onClick={() => { onAdd({ title, content, video_url }); setTitle(""); setContent(""); setVideoUrl(""); }}>
        <Plus className="size-4" /> Add lesson
      </Button>
    </div>
  );
}
