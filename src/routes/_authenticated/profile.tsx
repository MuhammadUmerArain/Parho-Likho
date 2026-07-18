import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Award,
  Camera,
  Flame,
  GraduationCap,
  LineChart as LineChartIcon,
  Loader2,
  Mail,
  Pencil,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { EXAMS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Parho Likho" }] }),
  component: ProfilePage,
});

function initialsOf(name?: string | null) {
  if (!name) return "S";
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("") || "S";
}

function ProfilePage() {
  const { data: user } = useCurrentUser();
  const { data: profile } = useProfile();
  const isTeacher = useIsTeacher();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [examTarget, setExamTarget] = useState(profile?.exam_target ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setBio(profile?.bio ?? "");
    setExamTarget(profile?.exam_target ?? "");
  }, [profile?.id]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["profile-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [attempts, tasks, streaks] = await Promise.all([
        supabase
          .from("test_attempts")
          .select("id, score, submitted_at, test_id")
          .eq("student_id", uid)
          .not("submitted_at", "is", null)
          .order("submitted_at", { ascending: false })
          .limit(50),
        supabase.from("tasks").select("id, done, created_at").eq("user_id", uid),
        supabase.rpc("get_activity_dates", { p_days: 30 }),
      ]);

      const rows = (attempts.data ?? []) as { id: string; score: number | null; submitted_at: string; test_id: string }[];
      const scored = rows.filter((r) => typeof r.score === "number");
      const best = scored.reduce((m, r) => Math.max(m, r.score ?? 0), 0);
      const avg = scored.length
        ? Math.round((scored.reduce((s, r) => s + (r.score ?? 0), 0) / scored.length) * 10) / 10
        : null;

      const taskRows = (tasks.data ?? []) as { done: boolean; created_at: string }[];
      const tasksDone = taskRows.filter((t) => t.done).length;

      // streak from activity dates
      const activeDates = new Set(((streaks.data ?? []) as { activity_date: string }[]).map((d) => d.activity_date));
      let streak = 0;
      const cursor = new Date();
      for (let i = 0; i < 60; i++) {
        const key = cursor.toISOString().slice(0, 10);
        if (activeDates.has(key)) streak++;
        else if (i > 0) break;
        cursor.setDate(cursor.getDate() - 1);
      }

      // ---- Chart series (last 30 days) ----
      const days: { key: string; label: string; short: string }[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        days.push({
          key: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
          short: String(d.getDate()),
        });
      }

      // Activity/streak series: 1 if active
      const activitySeries = days.map((d) => ({ date: d.short, label: d.label, active: activeDates.has(d.key) ? 1 : 0 }));

      // Scores series: score per attempt within last 30 days (chronological)
      const cutoff = new Date(today);
      cutoff.setDate(today.getDate() - 29);
      const scoreSeries = scored
        .filter((r) => new Date(r.submitted_at) >= cutoff)
        .slice()
        .sort((a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime())
        .map((r) => ({
          date: new Date(r.submitted_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
          score: Math.round(r.score ?? 0),
        }));

      // Tasks completion series: count of tasks (done) created per day
      const taskByDay = new Map<string, number>();
      for (const t of taskRows) {
        if (!t.done || !t.created_at) continue;
        const k = new Date(t.created_at).toISOString().slice(0, 10);
        taskByDay.set(k, (taskByDay.get(k) ?? 0) + 1);
      }
      const taskSeries = days.map((d) => ({ date: d.short, label: d.label, done: taskByDay.get(d.key) ?? 0 }));

      return {
        attempts: scored.length,
        best,
        avg,
        tasksDone,
        streak,
        recent: rows.slice(0, 5),
        activitySeries,
        scoreSeries,
        taskSeries,
      };
    },
  });


  const memberSince = useMemo(() => {
    if (!profile?.created_at) return "";
    const d = new Date(profile.created_at);
    return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }, [profile?.created_at]);

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file.");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB.");
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (up.error) { setUploading(false); return toast.error(up.error.message); }
    const signed = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365);
    if (signed.error || !signed.data?.signedUrl) { setUploading(false); return toast.error("Could not prepare image URL."); }
    const { error } = await supabase.from("profiles").update({ avatar_url: signed.data.signedUrl }).eq("id", user.id);
    setUploading(false);
    if (error) return toast.error(error.message);
    toast.success("Profile picture updated");
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  const saveEdits = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() || null, bio: bio.trim() || null, exam_target: examTarget || null })
      .eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  const name = profile?.full_name ?? "Add your name";
  const email = user?.email ?? "";
  const roleLabel = isTeacher ? "Teacher" : "Student";

  return (
    <div className="mx-auto max-w-5xl pb-10">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />

      {/* Bento grid */}
      <div className="grid grid-cols-6 gap-3 sm:gap-4">
        {/* Identity card — spans full row on mobile, 4 cols on desktop */}
        <Card className="col-span-6 md:col-span-4 relative overflow-hidden p-5 sm:p-7">
          <div
            aria-hidden
            className="absolute inset-0 opacity-70"
            style={{ background: "var(--gradient-hero, radial-gradient(circle at 20% 0%, hsl(var(--primary)/0.25), transparent 55%))" }}
          />
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 ring-4 ring-background shadow-xl">
                {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={name} /> : null}
                <AvatarFallback className="text-2xl font-semibold">{initialsOf(profile?.full_name)}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                aria-label="Change profile picture"
                className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border border-border bg-background shadow-md transition hover:scale-105 disabled:opacity-60"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="uppercase tracking-wide">{roleLabel}</Badge>
                {memberSince && <span className="text-xs text-muted-foreground">Member since {memberSince}</span>}
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold truncate">{name}</h1>
              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                <Mail className="h-4 w-4 shrink-0" />
                <span className="truncate">{email}</span>
              </div>
              {profile?.bio ? (
                <p className="mt-3 text-sm text-foreground/80 line-clamp-3">{profile.bio}</p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground italic">Add a short bio so mentors know who you are.</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4 mr-1.5" /> Edit profile
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/settings">Advanced settings</Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Exam target */}
        <Card className="col-span-3 md:col-span-2 p-5 flex flex-col justify-between min-h-[176px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Target className="h-3.5 w-3.5" /> Exam target
          </div>
          <div className="mt-2">
            {profile?.exam_target ? (
              <>
                <div className="font-display text-3xl font-bold">{profile.exam_target}</div>
                <p className="mt-1 text-xs text-muted-foreground">Every study path adapts to this goal.</p>
              </>
            ) : (
              <>
                <div className="font-display text-xl text-muted-foreground">Not set</div>
                <Button size="sm" variant="link" className="p-0 h-auto mt-1" onClick={() => setEditOpen(true)}>
                  Choose an exam →
                </Button>
              </>
            )}
          </div>
        </Card>

        {/* Streak */}
        <Card className="col-span-3 md:col-span-2 p-5 flex flex-col justify-between min-h-[176px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Flame className="h-3.5 w-3.5" /> Streak
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <div className="font-display text-4xl font-bold">{stats?.streak ?? 0}</div>
            <div className="text-sm text-muted-foreground">day{(stats?.streak ?? 0) === 1 ? "" : "s"}</div>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Keep it alive — do one thing today.</p>
        </Card>

        {/* Best score */}
        <Card className="col-span-2 md:col-span-2 p-5 min-h-[144px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Trophy className="h-3.5 w-3.5" /> Best score
          </div>
          <div className="mt-3 font-display text-3xl sm:text-4xl font-bold">
            {stats?.best ? `${Math.round(stats.best)}%` : "—"}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Across all mock tests.</p>
        </Card>

        {/* Average score */}
        <Card className="col-span-2 md:col-span-2 p-5 min-h-[144px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" /> Average
          </div>
          <div className="mt-3 font-display text-3xl sm:text-4xl font-bold">
            {stats?.avg !== null && stats?.avg !== undefined ? `${stats.avg}%` : "—"}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{stats?.attempts ?? 0} attempts submitted.</p>
        </Card>

        {/* Tasks done */}
        <Card className="col-span-2 md:col-span-2 p-5 min-h-[144px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Award className="h-3.5 w-3.5" /> Tasks done
          </div>
          <div className="mt-3 font-display text-3xl sm:text-4xl font-bold">{stats?.tasksDone ?? 0}</div>
          <p className="mt-1 text-xs text-muted-foreground">Small wins compound.</p>
        </Card>

        {/* Trends — charts */}
        <Card className="col-span-6 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LineChartIcon className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">Trends</h2>
            </div>
            <span className="text-xs text-muted-foreground">Last 30 days</span>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            {/* Streak activity */}
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <Flame className="h-3.5 w-3.5" /> Streak activity
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {(stats?.activitySeries ?? []).reduce((s, d) => s + d.active, 0)} / 30 days
                </span>
              </div>
              <div className="mt-3 h-40">
                {statsLoading ? (
                  <ChartSkeleton variant="area" />
                ) : (stats?.activitySeries ?? []).some((d) => d.active > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats?.activitySeries ?? []} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="streakFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.55} />
                          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={4} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 1]} ticks={[0, 1]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={24} />
                      <Tooltip content={<ActivityTip />} />
                      <Area type="stepAfter" dataKey="active" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#streakFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart
                    icon={<Flame className="h-5 w-5" />}
                    title="No activity yet"
                    hint="Log in daily to start your streak."
                  />
                )}
              </div>
            </div>

            {/* Scores */}
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <Trophy className="h-3.5 w-3.5" /> Mock scores
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  best {stats?.best ? `${Math.round(stats.best)}%` : "—"} · avg {stats?.avg != null ? `${stats.avg}%` : "—"}
                </span>
              </div>
              <div className="mt-3 h-40">
                {statsLoading ? (
                  <ChartSkeleton variant="line" />
                ) : stats && stats.scoreSeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.scoreSeries} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={28} />
                      <Tooltip content={<ScoreTip />} />
                      <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3, fill: "hsl(var(--primary))" }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart
                    icon={<Trophy className="h-5 w-5" />}
                    title="No mock tests yet"
                    hint="Take your first mock test to see scores here."
                  />
                )}
              </div>
            </div>

            {/* Tasks */}
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <Award className="h-3.5 w-3.5" /> Tasks completed
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {(stats?.taskSeries ?? []).reduce((s, d) => s + d.done, 0)} in 30d
                </span>
              </div>
              <div className="mt-3 h-40">
                {statsLoading ? (
                  <ChartSkeleton variant="bar" />
                ) : (stats?.taskSeries ?? []).some((d) => d.done > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.taskSeries ?? []} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={4} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={24} />
                      <Tooltip content={<TaskTip />} />
                      <Bar dataKey="done" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart
                    icon={<Award className="h-5 w-5" />}
                    title="No completed tasks yet"
                    hint="Tick off a task to see your rhythm build."
                  />
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Previous record */}
        <Card className="col-span-6 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">Previous record</h2>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link to="/analysis">See analysis →</Link>
            </Button>
          </div>
          {stats?.recent && stats.recent.length > 0 ? (
            <ul className="mt-4 divide-y divide-border/60">
              {stats.recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm truncate">Mock test</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(r.submitted_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <ScoreBar value={Math.max(0, Math.min(100, Math.round(r.score ?? 0)))} />
                    <div className="w-12 text-right font-semibold tabular-nums">{Math.round(r.score ?? 0)}%</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed p-6 text-center">
              <p className="text-sm text-muted-foreground">No mock tests submitted yet.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/mock-tests">Take your first mock test</Link>
              </Button>
            </div>
          )}
        </Card>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>Only your name, bio, and exam target are shown to mentors.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="pf-name">Full name</Label>
              <Input id="pf-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <Label htmlFor="pf-target">Exam target</Label>
              <Select value={examTarget} onValueChange={setExamTarget}>
                <SelectTrigger id="pf-target"><SelectValue placeholder="Choose an exam" /></SelectTrigger>
                <SelectContent>
                  {EXAMS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="pf-bio">Bio</Label>
              <Textarea id="pf-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A line or two about you…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={saveEdits} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ScoreBar({ value }: { value: number }) {
  return (
    <div className="hidden sm:block w-32 h-1.5 rounded-full bg-muted overflow-hidden">
      <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70" style={{ width: `${value}%` }} />
    </div>
  );
}

type TipPayload = { payload: { label?: string; date?: string; active?: number; score?: number; done?: number } };
function TipShell({ title, value }: { title: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
    </div>
  );
}
function ActivityTip({ active, payload }: { active?: boolean; payload?: TipPayload[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return <TipShell title={p.label ?? p.date ?? ""} value={p.active ? "Active day" : "No activity"} />;
}
function ScoreTip({ active, payload }: { active?: boolean; payload?: TipPayload[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return <TipShell title={p.date ?? ""} value={`${p.score ?? 0}%`} />;
}
function TaskTip({ active, payload }: { active?: boolean; payload?: TipPayload[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return <TipShell title={p.label ?? p.date ?? ""} value={`${p.done ?? 0} task${(p.done ?? 0) === 1 ? "" : "s"}`} />;
}
function EmptyChart({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed px-4 text-center">
      <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <div className="text-xs font-medium text-foreground">{title}</div>
      {hint ? <div className="text-[11px] text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function ChartSkeleton({ variant }: { variant: "area" | "line" | "bar" }) {
  if (variant === "bar") {
    return (
      <div className="flex h-full items-end gap-1.5 rounded-md border border-dashed p-3">
        {Array.from({ length: 14 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 animate-pulse rounded-sm bg-primary/15"
            style={{ height: `${25 + ((i * 37) % 60)}%`, animationDelay: `${i * 60}ms` }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="relative h-full overflow-hidden rounded-md border border-dashed">
      <div className="absolute inset-0 animate-pulse bg-[linear-gradient(180deg,hsl(var(--primary)/0.12),transparent_70%)]" />
      <div className="absolute inset-x-3 bottom-3 h-px bg-border" />
      <div className="absolute inset-x-3 top-1/2 h-px bg-border/60" />
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path
          d={variant === "area" ? "M0,30 L15,22 L30,26 L45,14 L60,20 L75,10 L100,16 L100,40 L0,40 Z" : "M0,28 L15,20 L30,24 L45,12 L60,18 L75,8 L100,14"}
          fill={variant === "area" ? "hsl(var(--primary) / 0.18)" : "none"}
          stroke="hsl(var(--primary) / 0.55)"
          strokeWidth="0.8"
          className="animate-pulse"
        />
      </svg>
    </div>
  );
}
