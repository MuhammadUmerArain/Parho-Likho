import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Brain, BookOpen, LineChart, MessageSquareHeart, Sparkles, Video, LibraryBig, Calendar as CalIcon, ListChecks, Presentation } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useIsTeacher, useProfile, useCurrentUser } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Parho Likho" }] }),
  component: Dashboard,
});

function Dashboard() {
  const isTeacher = useIsTeacher();
  const { data: profile } = useProfile();
  const { data: user } = useCurrentUser();

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats", user?.id, isTeacher],
    enabled: !!user,
    queryFn: async () => {
      if (isTeacher) {
        const [courses, lectures, students] = await Promise.all([
          supabase.from("courses").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id),
          supabase.from("lectures").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id),
          supabase.from("enrollments").select("id", { count: "exact", head: true }),
        ]);
        return { courses: courses.count ?? 0, lectures: lectures.count ?? 0, students: students.count ?? 0 };
      }
      const [attempts, enrollments, tasks] = await Promise.all([
        supabase.from("test_attempts").select("score").eq("student_id", user!.id).order("submitted_at", { ascending: false }).limit(10),
        supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("student_id", user!.id),
        supabase.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("done", false),
      ]);
      const scores = (attempts.data ?? []).map((a) => Number(a.score ?? 0));
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      return { attempts: scores.length, enrollments: enrollments.count ?? 0, openTasks: tasks.count ?? 0, avg: Math.round(avg) };
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋</h1>
        <p className="mt-1 text-muted-foreground">{isTeacher ? "Here's what's happening in your classroom." : "Your prep at a glance."}</p>
      </div>

      {isTeacher ? (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Courses" value={stats?.courses ?? 0} icon={BookOpen} />
          <StatCard label="Lectures" value={stats?.lectures ?? 0} icon={Presentation} />
          <StatCard label="Enrolled students" value={stats?.students ?? 0} icon={MessageSquareHeart} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Avg. mock score" value={`${stats?.avg ?? 0}%`} icon={LineChart} />
          <StatCard label="Attempts" value={stats?.attempts ?? 0} icon={Brain} />
          <StatCard label="Courses enrolled" value={stats?.enrollments ?? 0} icon={BookOpen} />
          <StatCard label="Open tasks" value={stats?.openTasks ?? 0} icon={ListChecks} />
        </div>
      )}

      {!isTeacher && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Overall progress</h3>
              <p className="text-sm text-muted-foreground">Based on your recent attempts and study plan completion.</p>
            </div>
            <span className="text-2xl font-semibold">{stats?.avg ?? 0}%</span>
          </div>
          <Progress value={stats?.avg ?? 0} className="mt-4" />
        </Card>
      )}

      <div>
        <h2 className="font-display text-xl font-semibold mb-4">Quick actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isTeacher ? (
            <>
              <ActionCard to="/teach/courses" icon={BookOpen} title="Create a course" body="Build modules & lessons." />
              <ActionCard to="/teach/lectures" icon={Video} title="Schedule a lecture" body="Live or recorded." />
              <ActionCard to="/materials" icon={LibraryBig} title="Upload material" body="Notes, past papers, guides." />
              <ActionCard to="/mentorship" icon={MessageSquareHeart} title="Mentor students" body="Accept requests & chat." />
              <ActionCard to="/calendar" icon={CalIcon} title="Calendar" body="Your teaching schedule." />
            </>
          ) : (
            <>
              <ActionCard to="/mock-tests" icon={Brain} title="Take a mock test" body="AI generates it for you." />
              <ActionCard to="/study-plan" icon={Sparkles} title="Get a study plan" body="Personalized to your gaps." />
              <ActionCard to="/materials" icon={LibraryBig} title="Browse materials" body="Past papers, notes, guides." />
              <ActionCard to="/courses" icon={BookOpen} title="Explore courses" body="Learn from teachers." />
              <ActionCard to="/mentorship" icon={MessageSquareHeart} title="Find a mentor" body="1:1 guidance." />
              <ActionCard to="/calendar" icon={CalIcon} title="Plan your week" body="Track exams & deadlines." />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: number | string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="mt-2 font-display text-3xl font-semibold">{value}</div>
    </Card>
  );
}

function ActionCard({ to, icon: Icon, title, body }: { to: string; icon: React.ComponentType<{ className?: string }>; title: string; body: string }) {
  return (
    <Card className="p-5 hover:shadow-[var(--shadow-soft)] transition">
      <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-5" /></div>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      <Button asChild variant="link" className="mt-2 px-0"><Link to={to}>Open →</Link></Button>
    </Card>
  );
}
