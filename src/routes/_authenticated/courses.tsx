import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/courses")({
  head: () => ({ meta: [{ title: "Courses — Parho Likho" }] }),
  component: BrowseCoursesPage,
});

function BrowseCoursesPage() {
  const { data: user } = useCurrentUser();
  const isTeacher = useIsTeacher();
  const qc = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ["published-courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Courses</h1>
        <p className="text-sm text-muted-foreground">Browse published courses from teachers and enroll to start learning.</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !courses?.length ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No published courses yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const enrolled = enrolledIds.has(c.id);
            return (
              <Card key={c.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">{c.title}</CardTitle>
                  {c.subject && <Badge variant="outline" className="w-fit">{c.subject}</Badge>}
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
