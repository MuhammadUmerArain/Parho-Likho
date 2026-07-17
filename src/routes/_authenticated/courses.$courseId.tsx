import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, PlayCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const Route = createFileRoute("/_authenticated/courses/$courseId")({
  head: () => ({ meta: [{ title: "Course — Parho Likho" }] }),
  component: CourseDetailPage,
});

function CourseDetailPage() {
  const { courseId } = Route.useParams();
  const { data: user } = useCurrentUser();
  const isTeacher = useIsTeacher();
  const qc = useQueryClient();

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

  const { data: enrollment } = useQuery({
    queryKey: ["enrollment", courseId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments").select("*")
        .eq("course_id", courseId).eq("student_id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const enroll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("enrollments").insert({ student_id: user!.id, course_id: courseId });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Enrolled"); qc.invalidateQueries({ queryKey: ["enrollment", courseId] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const unenroll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("enrollments").delete().eq("student_id", user!.id).eq("course_id", courseId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Unenrolled"); qc.invalidateQueries({ queryKey: ["enrollment", courseId] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!course) return <Card className="p-6">Course not found.</Card>;

  const isOwner = course.teacher_id === user?.id;
  const canViewContent = isOwner || !!enrollment;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm"><Link to="/courses"><ArrowLeft className="size-4" /> Back to courses</Link></Button>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-2xl font-display">{course.title}</CardTitle>
              <div className="flex items-center gap-2 mt-2">
                {course.subject && <Badge variant="outline">{course.subject}</Badge>}
                {!course.published && <Badge variant="secondary">Draft</Badge>}
              </div>
            </div>
            {isOwner ? (
              <Button asChild variant="outline"><Link to="/teach/courses/$courseId" params={{ courseId }}>Edit</Link></Button>
            ) : isTeacher ? null : enrollment ? (
              <Button variant="secondary" onClick={() => unenroll.mutate()} disabled={unenroll.isPending}>
                <CheckCircle2 className="size-4" /> Enrolled
              </Button>
            ) : (
              <Button onClick={() => enroll.mutate()} disabled={enroll.isPending}>Enroll</Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{course.description ?? "No description"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Curriculum</CardTitle></CardHeader>
        <CardContent>
          {!modules?.length ? (
            <p className="text-sm text-muted-foreground">No modules yet.</p>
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
                    <AccordionContent className="space-y-2">
                      {lessons.map((l: { id: string; title: string; content: string | null; video_url: string | null; position: number }) => (
                        <div key={l.id} className="rounded-md border border-border p-3">
                          <p className="text-sm font-medium">{l.position}. {l.title}</p>
                          {canViewContent ? (
                            <>
                              {l.video_url && (
                                <a href={l.video_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline">
                                  <PlayCircle className="size-3.5" /> Watch video
                                </a>
                              )}
                              {l.content && <p className="text-xs text-muted-foreground whitespace-pre-wrap mt-1">{l.content}</p>}
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-1">Enroll to view lesson content.</p>
                          )}
                        </div>
                      ))}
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
