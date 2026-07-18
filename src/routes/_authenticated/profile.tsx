import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteMyAccount } from "@/lib/account.functions";
import { Trash2 } from "lucide-react";
import {
  Award,
  BookOpen,
  Camera,
  Flame,
  GraduationCap,
  Handshake,
  Loader2,
  Mail,
  Pencil,
  Radio,
  Sparkles,
  Star,
  Target,
  Trophy,
  Upload,
  Users,
  Video,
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
  return isTeacher ? <TeacherProfile /> : <StudentProfile />;
}

function useSharedProfileState() {
  const { data: user } = useCurrentUser();
  const { data: profile } = useProfile();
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

  const saveEdits = async (opts?: { includeExamTarget?: boolean }) => {
    if (!user) return;
    setSaving(true);
    const payload: { full_name: string | null; bio: string | null; exam_target?: string | null } = {
      full_name: fullName.trim() || null,
      bio: bio.trim() || null,
    };
    if (opts?.includeExamTarget) payload.exam_target = examTarget || null;
    const { error } = await supabase.from("profiles").update(payload).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    setEditOpen(false);
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  return {
    user, profile, qc, fileRef, uploading, editOpen, setEditOpen,
    fullName, setFullName, bio, setBio, examTarget, setExamTarget,
    saving, memberSince, handleAvatar, saveEdits,
  };
}

/* ---------------- STUDENT ---------------- */

function StudentProfile() {
  const s = useSharedProfileState();
  const { user, profile, fileRef, uploading, editOpen, setEditOpen,
    fullName, setFullName, bio, setBio, examTarget, setExamTarget,
    saving, memberSince, handleAvatar, saveEdits } = s;

  const { data: stats } = useQuery({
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

      const activeDates = new Set(((streaks.data ?? []) as { activity_date: string }[]).map((d) => d.activity_date));
      let streak = 0;
      const cursor = new Date();
      for (let i = 0; i < 60; i++) {
        const key = cursor.toISOString().slice(0, 10);
        if (activeDates.has(key)) streak++;
        else if (i > 0) break;
        cursor.setDate(cursor.getDate() - 1);
      }

      return { attempts: scored.length, best, avg, tasksDone, streak, recent: rows.slice(0, 5) };
    },
  });

  const name = profile?.full_name ?? "Add your name";
  const email = user?.email ?? "";

  return (
    <div className="mx-auto max-w-5xl pb-10">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />

      <div className="grid grid-cols-6 gap-3 sm:gap-4">
        <IdentityCard
          role="Student"
          name={name}
          email={email}
          memberSince={memberSince}
          avatarUrl={profile?.avatar_url}
          bio={profile?.bio}
          bioFallback="Add a short bio so mentors know who you are."
          uploading={uploading}
          onPickAvatar={() => fileRef.current?.click()}
          onEdit={() => setEditOpen(true)}
        />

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

        <StatCard icon={<Trophy className="h-3.5 w-3.5" />} label="Best score"
          value={stats?.best ? `${Math.round(stats.best)}%` : "—"} hint="Across all mock tests." />
        <StatCard icon={<Sparkles className="h-3.5 w-3.5" />} label="Average"
          value={stats?.avg !== null && stats?.avg !== undefined ? `${stats.avg}%` : "—"}
          hint={`${stats?.attempts ?? 0} attempts submitted.`} />
        <StatCard icon={<Award className="h-3.5 w-3.5" />} label="Tasks done"
          value={String(stats?.tasksDone ?? 0)} hint="Small wins compound." />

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

        <div className="col-span-6"><DangerZone /></div>
      </div>

      <EditDialog
        open={editOpen} onOpenChange={setEditOpen}
        fullName={fullName} setFullName={setFullName}
        bio={bio} setBio={setBio}
        examTarget={examTarget} setExamTarget={setExamTarget}
        showExamTarget
        saving={saving}
        onSave={() => saveEdits({ includeExamTarget: true })}
      />
    </div>
  );
}

/* ---------------- TEACHER ---------------- */

function TeacherProfile() {
  const s = useSharedProfileState();
  const { user, profile, fileRef, uploading, editOpen, setEditOpen,
    fullName, setFullName, bio, setBio, examTarget, setExamTarget,
    saving, memberSince, handleAvatar, saveEdits } = s;

  const { data: stats } = useQuery({
    queryKey: ["teacher-profile-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [courses, lectures, materials, mentorships] = await Promise.all([
        supabase
          .from("courses")
          .select("id, title, subject, published, created_at")
          .eq("teacher_id", uid)
          .order("created_at", { ascending: false }),
        supabase
          .from("lectures")
          .select("id, title, scheduled_at, is_live, meeting_url, recording_url")
          .eq("teacher_id", uid)
          .order("scheduled_at", { ascending: false }),
        supabase
          .from("materials")
          .select("id")
          .eq("uploader_id", uid),
        supabase
          .from("mentorships")
          .select("id, status, created_at")
          .eq("teacher_id", uid),
      ]);

      const courseRows = (courses.data ?? []) as { id: string; title: string; subject: string | null; published: boolean; created_at: string }[];
      const lectureRows = (lectures.data ?? []) as { id: string; title: string; scheduled_at: string; is_live: boolean; meeting_url: string | null; recording_url: string | null }[];
      const mentorshipRows = (mentorships.data ?? []) as { status: string }[];

      // enrolled students across teacher's courses
      const courseIds = courseRows.map((c) => c.id);
      let studentsReached = 0;
      if (courseIds.length) {
        const { data: enrollRows } = await supabase
          .from("enrollments")
          .select("student_id")
          .in("course_id", courseIds);
        const uniq = new Set(((enrollRows ?? []) as { student_id: string }[]).map((e) => e.student_id));
        studentsReached = uniq.size;
      }

      return {
        courses: courseRows,
        coursesPublished: courseRows.filter((c) => c.published).length,
        lectures: lectureRows,
        liveCount: lectureRows.filter((l) => l.is_live).length,
        upcoming: lectureRows.filter((l) => new Date(l.scheduled_at) > new Date()).slice(0, 5),
        materialsCount: (materials.data ?? []).length,
        activeMentees: mentorshipRows.filter((m) => m.status === "active").length,
        pendingRequests: mentorshipRows.filter((m) => m.status === "pending").length,
        studentsReached,
      };
    },
  });

  const name = profile?.full_name ?? "Add your name";
  const email = user?.email ?? "";

  const cvBadge = profile?.cv_status === "approved"
    ? <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30">Verified teacher</Badge>
    : profile?.cv_status === "pending"
    ? <Badge variant="secondary">Verification pending</Badge>
    : profile?.cv_status === "rejected"
    ? <Badge variant="destructive">Verification rejected</Badge>
    : null;

  return (
    <div className="mx-auto max-w-5xl pb-10">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />

      <div className="grid grid-cols-6 gap-3 sm:gap-4">
        <IdentityCard
          role="Teacher"
          name={name}
          email={email}
          memberSince={memberSince}
          avatarUrl={profile?.avatar_url}
          bio={profile?.bio}
          bioFallback="Add a short bio — subjects you teach, exams you focus on, years of experience."
          uploading={uploading}
          onPickAvatar={() => fileRef.current?.click()}
          onEdit={() => setEditOpen(true)}
          extraBadge={cvBadge}
          accent="teacher"
        />

        {/* Students reached (hero stat for teachers) */}
        <Card className="col-span-3 md:col-span-2 p-5 flex flex-col justify-between min-h-[176px] relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Users className="h-3.5 w-3.5" /> Students reached
          </div>
          <div className="mt-2">
            <div className="font-display text-4xl font-bold">{stats?.studentsReached ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">Unique learners enrolled in your courses.</p>
          </div>
        </Card>

        {/* Active mentees */}
        <Card className="col-span-3 md:col-span-2 p-5 flex flex-col justify-between min-h-[176px]">
          <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
            <Handshake className="h-3.5 w-3.5" /> Mentees
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <div className="font-display text-4xl font-bold">{stats?.activeMentees ?? 0}</div>
            <div className="text-sm text-muted-foreground">active</div>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats?.pendingRequests ? `${stats.pendingRequests} pending request${stats.pendingRequests === 1 ? "" : "s"}` : "No pending requests."}
          </p>
          {stats?.pendingRequests ? (
            <Button asChild size="sm" variant="link" className="p-0 h-auto self-start mt-1">
              <Link to="/mentorship">Review requests →</Link>
            </Button>
          ) : null}
        </Card>

        <StatCard icon={<BookOpen className="h-3.5 w-3.5" />} label="Courses"
          value={String(stats?.courses.length ?? 0)}
          hint={`${stats?.coursesPublished ?? 0} published`} />
        <StatCard icon={<Video className="h-3.5 w-3.5" />} label="Lectures"
          value={String(stats?.lectures.length ?? 0)}
          hint={stats?.liveCount ? `${stats.liveCount} live now` : "Live + recorded"} />
        <StatCard icon={<Upload className="h-3.5 w-3.5" />} label="Materials"
          value={String(stats?.materialsCount ?? 0)}
          hint="Notes & past papers shared." />

        {/* Recent courses */}
        <Card className="col-span-6 md:col-span-3 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">Your courses</h2>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link to="/teach/courses">Manage →</Link>
            </Button>
          </div>
          {stats?.courses && stats.courses.length > 0 ? (
            <ul className="mt-4 divide-y divide-border/60">
              {stats.courses.slice(0, 5).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm truncate">{c.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {c.subject ?? "General"} · {new Date(c.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <Badge variant={c.published ? "default" : "secondary"} className="shrink-0">
                    {c.published ? "Published" : "Draft"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed p-6 text-center">
              <p className="text-sm text-muted-foreground">No courses yet.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/teach/courses/new">Create your first course</Link>
              </Button>
            </div>
          )}
        </Card>

        {/* Upcoming lectures */}
        <Card className="col-span-6 md:col-span-3 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">Upcoming lectures</h2>
            </div>
            <Button asChild size="sm" variant="ghost">
              <Link to="/teach/lectures">Schedule →</Link>
            </Button>
          </div>
          {stats?.upcoming && stats.upcoming.length > 0 ? (
            <ul className="mt-4 divide-y divide-border/60">
              {stats.upcoming.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm truncate">{l.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(l.scheduled_at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  {l.is_live ? (
                    <Badge className="bg-red-500/15 text-red-500 border-red-500/30 shrink-0">
                      <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />Live
                    </Badge>
                  ) : l.meeting_url ? (
                    <Badge variant="secondary" className="shrink-0">Zoom</Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0">Recorded</Badge>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed p-6 text-center">
              <p className="text-sm text-muted-foreground">Nothing scheduled.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/teach/lectures">Schedule a lecture</Link>
              </Button>
            </div>
          )}
        </Card>

        {/* Impact ribbon */}
        <Card className="col-span-6 p-5 sm:p-6 relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 opacity-60"
            style={{ background: "var(--gradient-hero, radial-gradient(circle at 80% 100%, hsl(var(--primary)/0.18), transparent 55%))" }}
          />
          <div className="relative flex flex-wrap items-center gap-4">
            <Star className="h-6 w-6 text-primary" />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-semibold">Your teaching impact</h3>
              <p className="text-sm text-muted-foreground">
                {stats?.studentsReached ?? 0} students · {stats?.coursesPublished ?? 0} published courses · {stats?.lectures.length ?? 0} lectures · {stats?.materialsCount ?? 0} materials shared.
              </p>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to="/teach/courses/new">New course</Link>
            </Button>
          </div>
        </Card>

        <div className="col-span-6"><DangerZone /></div>
      </div>

      <EditDialog
        open={editOpen} onOpenChange={setEditOpen}
        fullName={fullName} setFullName={setFullName}
        bio={bio} setBio={setBio}
        examTarget={examTarget} setExamTarget={setExamTarget}
        showExamTarget={false}
        saving={saving}
        onSave={() => saveEdits({ includeExamTarget: false })}
      />
    </div>
  );
}

/* ---------------- Shared bits ---------------- */

function IdentityCard(props: {
  role: string;
  name: string;
  email: string;
  memberSince: string;
  avatarUrl?: string | null;
  bio?: string | null;
  bioFallback: string;
  uploading: boolean;
  onPickAvatar: () => void;
  onEdit: () => void;
  extraBadge?: React.ReactNode;
  accent?: "student" | "teacher";
}) {
  return (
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
            {props.avatarUrl ? <AvatarImage src={props.avatarUrl} alt={props.name} /> : null}
            <AvatarFallback className="text-2xl font-semibold">{initialsOf(props.name)}</AvatarFallback>
          </Avatar>
          <button
            type="button"
            onClick={props.onPickAvatar}
            disabled={props.uploading}
            aria-label="Change profile picture"
            className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border border-border bg-background shadow-md transition hover:scale-105 disabled:opacity-60"
          >
            {props.uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="uppercase tracking-wide">{props.role}</Badge>
            {props.extraBadge}
            {props.memberSince && <span className="text-xs text-muted-foreground">Member since {props.memberSince}</span>}
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold truncate">{props.name}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground min-w-0">
            <Mail className="h-4 w-4 shrink-0" />
            <span className="truncate">{props.email}</span>
          </div>
          {props.bio ? (
            <p className="mt-3 text-sm text-foreground/80 line-clamp-3">{props.bio}</p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground italic">{props.bioFallback}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={props.onEdit}>
              <Pencil className="h-4 w-4 mr-1.5" /> Edit profile
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/settings">Advanced settings</Link>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <Card className="col-span-2 md:col-span-2 p-5 min-h-[144px]">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
        {icon} {label}
      </div>
      <div className="mt-3 font-display text-3xl sm:text-4xl font-bold">{value}</div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}

function ScoreBar({ value }: { value: number }) {
  return (
    <div className="hidden sm:block w-32 h-1.5 rounded-full bg-muted overflow-hidden">
      <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70" style={{ width: `${value}%` }} />
    </div>
  );
}

function EditDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  fullName: string; setFullName: (v: string) => void;
  bio: string; setBio: (v: string) => void;
  examTarget: string; setExamTarget: (v: string) => void;
  showExamTarget: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            {props.showExamTarget
              ? "Only your name, bio, and exam target are shown to mentors."
              : "Your name and bio appear to students on your courses and mentorship page."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="pf-name">Full name</Label>
            <Input id="pf-name" value={props.fullName} onChange={(e) => props.setFullName(e.target.value)} placeholder="Your name" />
          </div>
          {props.showExamTarget && (
            <div>
              <Label htmlFor="pf-target">Exam target</Label>
              <Select value={props.examTarget} onValueChange={props.setExamTarget}>
                <SelectTrigger id="pf-target"><SelectValue placeholder="Choose an exam" /></SelectTrigger>
                <SelectContent>
                  {EXAMS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="pf-bio">Bio</Label>
            <Textarea id="pf-bio" rows={4} value={props.bio} onChange={(e) => props.setBio(e.target.value)}
              placeholder={props.showExamTarget ? "A line or two about you…" : "Subjects you teach, exams you focus on, experience…"} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button onClick={props.onSave} disabled={props.saving}>
            {props.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DangerZone() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const deleteFn = useServerFn(deleteMyAccount);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteFn();
      toast.success("Your account has been deleted.");
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete account");
      setBusy(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6 border-destructive/40">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-destructive">Danger zone</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
        </div>
        <Button variant="destructive" size="sm" onClick={() => { setConfirm(""); setOpen(true); }}>
          <Trash2 className="h-4 w-4 mr-1.5" /> Delete account
        </Button>
      </div>

      <Dialog open={open} onOpenChange={(v) => { if (!busy) setOpen(v); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This will permanently remove your profile, courses, materials, messages, and all activity. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-delete">Type <span className="font-mono font-semibold">DELETE</span> to confirm</Label>
            <Input id="confirm-delete" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="DELETE" autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={busy || confirm !== "DELETE"}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete forever"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
