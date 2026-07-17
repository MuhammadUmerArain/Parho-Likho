import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Brain, BookOpen, LineChart, MessageSquareHeart, Sparkles, Video, LibraryBig, Calendar as CalIcon, ListChecks, Presentation } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";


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

  const { data: stats, isLoading: statsLoading } = useQuery({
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
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-emerald p-6 text-primary-foreground shadow-elegant sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-gold/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 size-72 rounded-full bg-[oklch(0.62_0.14_165_/_0.35)] blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur">
            <Sparkles className="size-3" /> {isTeacher ? "Teacher console" : "Your prep, curated"}
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {isTeacher ? "Welcome back" : "Welcome back"}
            {profile?.full_name ? <span className="text-gold">, {profile.full_name.split(" ")[0]}</span> : ""}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-base">
            {isTeacher
              ? "Manage your courses, lectures, and mentees from one place."
              : "AI mock tests, personalized study plans, and everything you need for competitive exams."}
          </p>
        </div>
      </section>

      {statsLoading ? (
        <div className={`grid gap-4 ${isTeacher ? "md:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
          {Array.from({ length: isTeacher ? 3 : 4 }).map((_, i) => (
            <Card key={i} className="p-5 shadow-soft border-border/60">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="size-8 rounded-lg" />
              </div>
              <Skeleton className="mt-4 h-8 w-16" />
            </Card>
          ))}
        </div>
      ) : isTeacher ? (
        <div className="grid gap-4 md:grid-cols-3 animate-fade-in">
          <StatCard label="Courses" value={stats?.courses ?? 0} icon={BookOpen} />
          <StatCard label="Lectures" value={stats?.lectures ?? 0} icon={Presentation} />
          <StatCard label="Enrolled students" value={stats?.students ?? 0} icon={MessageSquareHeart} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in">
          <StatCard label="Avg. mock score" value={`${stats?.avg ?? 0}%`} icon={LineChart} accent />
          <StatCard label="Attempts" value={stats?.attempts ?? 0} icon={Brain} />
          <StatCard label="Courses enrolled" value={stats?.enrollments ?? 0} icon={BookOpen} />
          <StatCard label="Open tasks" value={stats?.openTasks ?? 0} icon={ListChecks} />
        </div>
      )}

      {!isTeacher && (
        statsLoading ? (
          <Card className="p-6 shadow-soft border-border/60">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64" />
              </div>
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="mt-5 h-2 w-full" />
          </Card>
        ) : (
        <Card className="overflow-hidden border-border/60 p-6 shadow-soft animate-fade-in">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold">Overall progress</h3>
              <p className="text-sm text-muted-foreground">Based on your recent attempts and study plan completion.</p>
            </div>
            <span className="font-display text-3xl font-bold tabular-nums text-primary">{stats?.avg ?? 0}%</span>
          </div>
          <Progress value={stats?.avg ?? 0} className="mt-5 h-2" />
        </Card>
        )
      )}


      <div>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-xl font-semibold tracking-tight">Quick actions</h2>
          <span className="text-xs text-muted-foreground">Jump back in</span>
        </div>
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
              <ActionCard to="/mock-tests" icon={Brain} title="Take a mock test" body="AI generates it for you." featured />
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

function StatCard({ label, value, icon: Icon, accent }: { label: string; value: number | string; icon: React.ComponentType<{ className?: string }>; accent?: boolean }) {
  return (
    <Card className="group relative overflow-hidden border-border/60 p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-elegant">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className={`grid size-8 place-items-center rounded-lg ${accent ? "bg-gradient-gold text-gold-foreground shadow-gold" : "bg-primary/10 text-primary"}`}>
          <Icon className="size-4" />
        </div>
      </div>
      <div className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight">{value}</div>
    </Card>
  );
}

function ActionCard({ to, icon: Icon, title, body, featured }: { to: string; icon: React.ComponentType<{ className?: string }>; title: string; body: string; featured?: boolean }) {
  return (
    <Link
      to={to}
      className={`group relative block overflow-hidden rounded-2xl border p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-elegant animate-fade-in ${
        featured
          ? "border-transparent bg-gradient-emerald text-primary-foreground"
          : "border-border/60 bg-card"
      }`}
    >
      {featured && <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-gold/20 blur-2xl" />}
      <div className="relative">
        <div className={`grid size-10 place-items-center rounded-xl ${featured ? "bg-white/15 text-white backdrop-blur" : "bg-primary/10 text-primary"}`}>
          <Icon className="size-5" />
        </div>
        <h3 className={`mt-4 font-display text-base font-semibold ${featured ? "text-white" : ""}`}>{title}</h3>
        <p className={`mt-1 text-sm ${featured ? "text-white/75" : "text-muted-foreground"}`}>{body}</p>
        <div className={`mt-3 inline-flex items-center gap-1 text-sm font-medium ${featured ? "text-gold" : "text-primary"}`}>
          Open <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
        </div>
      </div>
    </Link>
  );
}

