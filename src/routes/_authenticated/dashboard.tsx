import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Brain, BookOpen, LineChart, MessageSquareHeart, Sparkles, Video, LibraryBig,
  Calendar as CalIcon, ListChecks, Presentation, Flame, Trophy, Medal,
  Sigma, Atom, FlaskConical, Dna, Languages, Cpu, MessageCircleQuestion,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

import { supabase } from "@/integrations/supabase/client";
import { useIsTeacher, useProfile, useCurrentUser } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Parho Likho" }] }),
  component: Dashboard,
});

const SUBJECTS = [
  { name: "Mathematics", icon: Sigma, tint: "from-indigo-500/25 to-indigo-500/5", ring: "ring-indigo-400/30", fg: "text-indigo-300" },
  { name: "Physics", icon: Atom, tint: "from-sky-500/25 to-sky-500/5", ring: "ring-sky-400/30", fg: "text-sky-300" },
  { name: "Chemistry", icon: FlaskConical, tint: "from-fuchsia-500/25 to-fuchsia-500/5", ring: "ring-fuchsia-400/30", fg: "text-fuchsia-300" },
  { name: "Biology", icon: Dna, tint: "from-emerald-500/25 to-emerald-500/5", ring: "ring-emerald-400/30", fg: "text-emerald-300" },
  { name: "English", icon: Languages, tint: "from-rose-500/25 to-rose-500/5", ring: "ring-rose-400/30", fg: "text-rose-300" },
  { name: "Computer", icon: Cpu, tint: "from-amber-500/25 to-amber-500/5", ring: "ring-amber-400/30", fg: "text-amber-300" },
];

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
            Welcome back{profile?.full_name ? <span className="text-gold">, {profile.full_name.split(" ")[0]}</span> : ""}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-base">
            {isTeacher
              ? "Manage your courses, lectures, and mentees from one place."
              : "Keep your streak alive — a little every day beats cramming."}
          </p>
        </div>
      </section>

      {!isTeacher && <StreakCard />}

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

      {!isTeacher && !statsLoading && (
        <Card className="overflow-hidden border-border/60 p-6 shadow-soft animate-fade-in">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold">Overall progress</h3>
              <p className="text-sm text-muted-foreground">Based on your recent attempts and study plan.</p>
            </div>
            <span className="font-display text-3xl font-bold tabular-nums text-primary">{stats?.avg ?? 0}%</span>
          </div>
          <Progress value={stats?.avg ?? 0} className="mt-5 h-2" />
        </Card>
      )}

      {!isTeacher && (
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight">Practice by subject</h2>
            <span className="text-xs text-muted-foreground">Tap to generate a mock test</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {SUBJECTS.map((s) => (
              <Link
                key={s.name}
                to="/mock-tests"
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-elegant animate-fade-in ring-1",
                  s.tint, s.ring,
                )}
              >
                <div className={cn("grid size-10 place-items-center rounded-xl bg-background/40 backdrop-blur", s.fg)}>
                  <s.icon className="size-5" />
                </div>
                <div className="absolute inset-x-4 bottom-3">
                  <p className="font-display text-sm font-semibold leading-tight">{s.name}</p>
                  <p className={cn("text-[11px] font-medium opacity-80", s.fg)}>Start →</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!isTeacher && <Leaderboard currentUserId={user?.id ?? null} />}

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
              <ActionCard to="/doubts" icon={MessageCircleQuestion} title="Instant doubt solver" body="Ask the AI tutor anything." featured />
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

/* -------------------- Streak -------------------- */

function StreakCard() {
  const { data, isLoading } = useQuery({
    queryKey: ["activity-dates"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_activity_dates", { p_days: 30 });
      if (error) throw error;
      return (data ?? []).map((d: { activity_date: string }) => d.activity_date);
    },
  });

  const { streak, weekDots } = useMemoStreak(data ?? []);

  return (
    <Card className="relative overflow-hidden border-border/60 p-5 shadow-soft animate-fade-in sm:p-6">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-orange-500/15 blur-3xl" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-elegant">
            <Flame className="size-7" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Current streak</p>
            {isLoading ? (
              <Skeleton className="mt-1 h-8 w-24" />
            ) : (
              <p className="font-display text-3xl font-bold tabular-nums">
                {streak} <span className="text-base font-medium text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
              </p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {streak > 0 ? "Keep it going — one task or test today." : "Do one thing today to start your streak."}
            </p>
          </div>
        </div>
        <div className="flex items-end gap-1.5">
          {weekDots.map((d) => (
            <div key={d.key} className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "size-8 rounded-lg border transition",
                  d.active
                    ? "border-transparent bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-gold"
                    : "border-border/60 bg-background/40",
                )}
                aria-label={`${d.label}: ${d.active ? "active" : "inactive"}`}
              >
                {d.active && <Flame className="m-1.5 size-5" />}
              </div>
              <span className="text-[10px] font-medium uppercase text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function useMemoStreak(dates: string[]) {
  const set = new Set(dates);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // streak = consecutive days ending today (or yesterday if today not active yet)
  let streak = 0;
  const cursor = new Date(today);
  if (!set.has(iso(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (set.has(iso(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const weekDots = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - (6 - i));
    return {
      key: iso(d),
      label: ["S", "M", "T", "W", "T", "F", "S"][d.getUTCDay()],
      active: set.has(iso(d)),
    };
  });

  return { streak, weekDots };
}

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

/* -------------------- Leaderboard -------------------- */

type LeaderRow = {
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  attempts: number;
  avg_score: number;
  best_score: number;
};

function Leaderboard({ currentUserId }: { currentUserId: string | null }) {
  return (
    <div className="animate-fade-in">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight flex items-center gap-2">
          <Trophy className="size-5 text-gold" /> Leaderboard
        </h2>
        <span className="text-xs text-muted-foreground">Top mock-test scorers</span>
      </div>
      <Card className="border-border/60 p-4 shadow-soft sm:p-5">
        <Tabs defaultValue="weekly">
          <TabsList className="grid w-full max-w-xs grid-cols-2">
            <TabsTrigger value="weekly">This week</TabsTrigger>
            <TabsTrigger value="all">All-time</TabsTrigger>
          </TabsList>
          <TabsContent value="weekly" className="mt-4">
            <LeaderList period="weekly" currentUserId={currentUserId} />
          </TabsContent>
          <TabsContent value="all" className="mt-4">
            <LeaderList period="all" currentUserId={currentUserId} />
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}

function LeaderList({ period, currentUserId }: { period: "weekly" | "all"; currentUserId: string | null }) {
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", period],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leaderboard", { p_period: period, p_limit: 10 });
      if (error) throw error;
      return (data ?? []) as LeaderRow[];
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-border/60 py-10 text-center">
        <Medal className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">No scores yet</p>
        <p className="text-xs text-muted-foreground">Take a mock test to appear on the leaderboard.</p>
      </div>
    );
  }

  return (
    <ol className="space-y-2">
      {data.map((row, i) => {
        const rank = i + 1;
        const isMe = row.student_id === currentUserId;
        return (
          <li
            key={row.student_id}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3 transition",
              isMe ? "border-primary/60 bg-primary/5" : "border-border/60 bg-background/40",
            )}
          >
            <div className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg font-display font-bold tabular-nums",
              rank === 1 && "bg-gradient-to-br from-amber-400 to-yellow-600 text-black shadow-gold",
              rank === 2 && "bg-gradient-to-br from-zinc-300 to-zinc-500 text-black",
              rank === 3 && "bg-gradient-to-br from-orange-400 to-orange-700 text-white",
              rank > 3 && "bg-muted text-muted-foreground",
            )}>
              {rank}
            </div>
            <Avatar className="size-9">
              <AvatarImage src={row.avatar_url ?? undefined} alt={row.full_name} />
              <AvatarFallback>{row.full_name.slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {row.full_name}{isMe && <span className="ml-1.5 text-xs font-medium text-primary">(you)</span>}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {row.attempts} attempt{row.attempts === 1 ? "" : "s"} · best {row.best_score}%
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-bold tabular-nums">{row.avg_score}%</p>
              <p className="text-[10px] font-medium uppercase text-muted-foreground">avg</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------- Cards -------------------- */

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
