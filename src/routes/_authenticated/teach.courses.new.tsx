import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronUp,
  GripVertical, Layers, ListChecks, Plus, Rocket, Sparkles, Trash2, Video, FileText,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SUBJECTS, EXAMS, LEVELS } from "@/lib/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { OWNERSHIP_CONFIRMATION_TEXT } from "@/lib/ownership-confirmation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/teach/courses/new")({
  head: () => ({ meta: [{ title: "Build a Course — Parho Likho" }] }),
  component: CourseBuilderPage,
});

type DraftLesson = { id: string; title: string; video_url: string; content: string };
type DraftModule = { id: string; title: string; lessons: DraftLesson[] };

const uid = () => Math.random().toString(36).slice(2, 10);

const STEPS = [
  { key: "basics", label: "Basics", icon: BookOpen, hint: "Name your course" },
  { key: "curriculum", label: "Curriculum", icon: Layers, hint: "Modules & lessons" },
  { key: "review", label: "Review", icon: Rocket, hint: "Publish or save draft" },
] as const;

function CourseBuilderPage() {
  const isTeacher = useIsTeacher();
  const { data: user } = useCurrentUser();
  const navigate = useNavigate();

  const [stepIdx, setStepIdx] = useState(0);

  // Basics
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState<string>("");
  const [exam, setExam] = useState<string>("");
  const [level, setLevel] = useState<string>("");
  const [coverUrl, setCoverUrl] = useState("");

  // Curriculum
  const [modules, setModules] = useState<DraftModule[]>([
    { id: uid(), title: "Module 1", lessons: [{ id: uid(), title: "Introduction", video_url: "", content: "" }] },
  ]);

  // Publish flag
  const [publish, setPublish] = useState(false);
  const [ownershipOk, setOwnershipOk] = useState(false);

  const totalLessons = useMemo(() => modules.reduce((n, m) => n + m.lessons.length, 0), [modules]);
  const basicsValid = title.trim().length >= 3;
  const curriculumValid =
    modules.length > 0 &&
    modules.every((m) => m.title.trim().length > 0 && m.lessons.length > 0 && m.lessons.every((l) => l.title.trim().length > 0));

  const canNext = stepIdx === 0 ? basicsValid : stepIdx === 1 ? curriculumValid : true;

  const create = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const { data: course, error: cErr } = await supabase
        .from("courses")
        .insert({
          teacher_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          subject: subject || null,
          exam: exam || null,
          level: level || null,
          cover_url: coverUrl.trim() || null,
          published: publish,
          ownership_confirmed: true,
          ownership_confirmed_at: new Date().toISOString(),
          ownership_confirmation_text: OWNERSHIP_CONFIRMATION_TEXT,
        })
        .select("id")
        .single();
      if (cErr) throw cErr;

      // Insert modules sequentially to preserve position and capture ids for lessons.
      for (let mi = 0; mi < modules.length; mi++) {
        const m = modules[mi];
        const { data: modRow, error: mErr } = await supabase
          .from("course_modules")
          .insert({ course_id: course.id, title: m.title.trim(), position: mi + 1 })
          .select("id")
          .single();
        if (mErr) throw mErr;

        const lessonRows = m.lessons.map((l, li) => ({
          module_id: modRow.id,
          title: l.title.trim(),
          video_url: l.video_url.trim() || null,
          content: l.content.trim() || null,
          position: li + 1,
        }));
        if (lessonRows.length) {
          const { error: lErr } = await supabase.from("course_lessons").insert(lessonRows);
          if (lErr) throw lErr;
        }
      }
      return course.id as string;
    },
    onSuccess: (courseId) => {
      toast.success(publish ? "Course published" : "Draft saved");
      navigate({ to: "/teach/courses/$courseId", params: { courseId } });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create course"),
  });

  if (!isTeacher) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-6">Only teachers can build courses.</Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/teach/courses"><ArrowLeft className="size-4" /> My Courses</Link>
        </Button>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3.5" /> Professional course builder
        </div>
      </div>

      <div>
        <h1 className="font-display text-2xl font-semibold">Build a new course</h1>
        <p className="text-sm text-muted-foreground">A guided flow — set the basics, design the curriculum, then publish.</p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const done = i < stepIdx;
          const active = i === stepIdx;
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => (i <= stepIdx ? setStepIdx(i) : null)}
                disabled={i > stepIdx}
                className={cn(
                  "w-full text-left rounded-lg border p-2 sm:p-3 transition-colors",
                  active && "border-primary bg-primary/5",
                  done && "border-primary/40 bg-primary/5",
                  !active && !done && "border-border bg-card",
                  i > stepIdx && "opacity-60 cursor-not-allowed",
                )}
                aria-current={active ? "step" : undefined}
              >
                <div className="flex items-center gap-2 sm:flex-row flex-col sm:text-left text-center">
                  <span className={cn(
                    "grid size-6 sm:size-7 place-items-center rounded-full border text-[11px] sm:text-xs font-semibold shrink-0",
                    done ? "bg-primary text-primary-foreground border-primary" :
                    active ? "border-primary text-primary" : "border-border text-muted-foreground",
                  )}>
                    {done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <div className="min-w-0 w-full">
                    <p className="text-xs sm:text-sm font-medium flex items-center justify-center sm:justify-start gap-1.5"><Icon className="size-3.5 hidden sm:inline" />{s.label}</p>
                    <p className="hidden sm:block text-[11px] text-muted-foreground truncate">{s.hint}</p>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {stepIdx === 0 && (
        <BasicsStep
          title={title} setTitle={setTitle}
          description={description} setDescription={setDescription}
          subject={subject} setSubject={setSubject}
          exam={exam} setExam={setExam}
          level={level} setLevel={setLevel}
          coverUrl={coverUrl} setCoverUrl={setCoverUrl}
        />
      )}

      {stepIdx === 1 && (
        <CurriculumStep modules={modules} setModules={setModules} totalLessons={totalLessons} />
      )}

      {stepIdx === 2 && (
        <ReviewStep
          title={title} description={description} subject={subject} exam={exam} level={level}
          coverUrl={coverUrl} modules={modules} totalLessons={totalLessons}
          publish={publish} setPublish={setPublish}
          ownershipOk={ownershipOk} setOwnershipOk={setOwnershipOk}
        />
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          variant="outline"
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          disabled={stepIdx === 0 || create.isPending}
        >
          <ArrowLeft className="size-4" /> Back
        </Button>
        {stepIdx < STEPS.length - 1 ? (
          <Button onClick={() => canNext && setStepIdx((i) => i + 1)} disabled={!canNext}>
            Continue <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={() => create.mutate()} disabled={create.isPending || !basicsValid || !curriculumValid || !ownershipOk}>
            {create.isPending ? "Saving…" : publish ? (<><Rocket className="size-4" /> Publish course</>) : (<><Check className="size-4" /> Save as draft</>)}
          </Button>
        )}
      </div>
    </div>
  );
}

function BasicsStep(props: {
  title: string; setTitle: (v: string) => void;
  description: string; setDescription: (v: string) => void;
  subject: string; setSubject: (v: string) => void;
  exam: string; setExam: (v: string) => void;
  level: string; setLevel: (v: string) => void;
  coverUrl: string; setCoverUrl: (v: string) => void;
}) {
  return (
    <Card>
      <CardHeader><CardTitle>Course basics</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label>Title <span className="text-destructive">*</span></Label>
          <Input value={props.title} onChange={(e) => props.setTitle(e.target.value)} placeholder="e.g. Complete Physics for NUST Entry Test" />
          <p className="text-xs text-muted-foreground">A clear, specific title helps students find your course.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Select value={props.subject} onValueChange={props.setSubject}>
              <SelectTrigger><SelectValue placeholder="Choose subject" /></SelectTrigger>
              <SelectContent>{SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Exam</Label>
            <Select value={props.exam} onValueChange={props.setExam}>
              <SelectTrigger><SelectValue placeholder="Target exam" /></SelectTrigger>
              <SelectContent>{EXAMS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Level</Label>
            <Select value={props.level} onValueChange={props.setLevel}>
              <SelectTrigger><SelectValue placeholder="Difficulty" /></SelectTrigger>
              <SelectContent>{LEVELS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Short description</Label>
          <Textarea rows={4} value={props.description} onChange={(e) => props.setDescription(e.target.value)}
            placeholder="What will students learn? Who is this for?" />
        </div>

        <div className="space-y-1.5">
          <Label>Cover image URL (optional)</Label>
          <Input value={props.coverUrl} onChange={(e) => props.setCoverUrl(e.target.value)} placeholder="https://…" />
        </div>
      </CardContent>
    </Card>
  );
}

function CurriculumStep({
  modules, setModules, totalLessons,
}: {
  modules: DraftModule[];
  setModules: React.Dispatch<React.SetStateAction<DraftModule[]>>;
  totalLessons: number;
}) {
  const addModule = () =>
    setModules((ms) => [...ms, { id: uid(), title: `Module ${ms.length + 1}`, lessons: [{ id: uid(), title: "New lesson", video_url: "", content: "" }] }]);

  const removeModule = (id: string) => setModules((ms) => ms.filter((m) => m.id !== id));
  const moveModule = (id: string, dir: -1 | 1) => setModules((ms) => {
    const idx = ms.findIndex((m) => m.id === id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= ms.length) return ms;
    const copy = ms.slice();
    [copy[idx], copy[j]] = [copy[j], copy[idx]];
    return copy;
  });
  const patchModule = (id: string, patch: Partial<DraftModule>) =>
    setModules((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const addLesson = (mid: string) =>
    setModules((ms) => ms.map((m) => (m.id === mid ? { ...m, lessons: [...m.lessons, { id: uid(), title: `Lesson ${m.lessons.length + 1}`, video_url: "", content: "" }] } : m)));
  const removeLesson = (mid: string, lid: string) =>
    setModules((ms) => ms.map((m) => (m.id === mid ? { ...m, lessons: m.lessons.filter((l) => l.id !== lid) } : m)));
  const patchLesson = (mid: string, lid: string, patch: Partial<DraftLesson>) =>
    setModules((ms) => ms.map((m) => (m.id === mid ? { ...m, lessons: m.lessons.map((l) => (l.id === lid ? { ...l, ...patch } : l)) } : m)));
  const moveLesson = (mid: string, lid: string, dir: -1 | 1) =>
    setModules((ms) => ms.map((m) => {
      if (m.id !== mid) return m;
      const idx = m.lessons.findIndex((l) => l.id === lid);
      const j = idx + dir;
      if (idx < 0 || j < 0 || j >= m.lessons.length) return m;
      const ls = m.lessons.slice();
      [ls[idx], ls[j]] = [ls[j], ls[idx]];
      return { ...m, lessons: ls };
    }));

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle>Curriculum</CardTitle>
          <p className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-1">
            <Badge variant="secondary">{modules.length} modules</Badge>
            <Badge variant="secondary">{totalLessons} lessons</Badge>
          </p>
        </div>
        <Button size="sm" onClick={addModule} className="w-full sm:w-auto shrink-0"><Plus className="size-4" /> Add module</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {modules.map((m, mi) => (
          <div key={m.id} className="rounded-lg border border-border bg-card/40">
            <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
              <GripVertical className="size-4 text-muted-foreground shrink-0 hidden sm:block" />
              <span className="text-xs text-muted-foreground shrink-0">M{mi + 1}</span>
              <Input
                value={m.title}
                onChange={(e) => patchModule(m.id, { title: e.target.value })}
                placeholder="Module title"
                className="flex-1 min-w-0 h-8"
              />
              <div className="flex items-center gap-0.5 ml-auto">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => moveModule(m.id, -1)} disabled={mi === 0} aria-label="Move up">
                  <ChevronUp className="size-4" />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => moveModule(m.id, 1)} disabled={mi === modules.length - 1} aria-label="Move down">
                  <ChevronDown className="size-4" />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => removeModule(m.id)} disabled={modules.length === 1} aria-label="Delete module">
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </div>

            <div className="space-y-3 p-3">
              {m.lessons.map((l, li) => (
                <div key={l.id} className="rounded-md border border-border p-3 space-y-2 bg-background/40">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground shrink-0">L{li + 1}</span>
                    <Input
                      value={l.title}
                      onChange={(e) => patchLesson(m.id, l.id, { title: e.target.value })}
                      placeholder="Lesson title"
                      className="h-8 flex-1 min-w-0"
                    />
                    <div className="flex items-center gap-0.5 ml-auto">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => moveLesson(m.id, l.id, -1)} disabled={li === 0}>
                        <ChevronUp className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => moveLesson(m.id, l.id, 1)} disabled={li === m.lessons.length - 1}>
                        <ChevronDown className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => removeLesson(m.id, l.id)} disabled={m.lessons.length === 1}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="relative">
                      <Video className="pointer-events-none absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
                      <Input
                        value={l.video_url}
                        onChange={(e) => patchLesson(m.id, l.id, { video_url: e.target.value })}
                        placeholder="Video URL (YouTube/Vimeo)"
                        className="pl-7"
                      />
                    </div>
                    <div className="relative">
                      <FileText className="pointer-events-none absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
                      <Input
                        value={l.content}
                        onChange={(e) => patchLesson(m.id, l.id, { content: e.target.value })}
                        placeholder="Short notes / description"
                        className="pl-7"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => addLesson(m.id)} className="w-full sm:w-auto">
                <Plus className="size-4" /> Add lesson
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ReviewStep({
  title, description, subject, exam, level, coverUrl, modules, totalLessons, publish, setPublish,
  ownershipOk, setOwnershipOk,
}: {
  title: string; description: string; subject: string; exam: string; level: string; coverUrl: string;
  modules: DraftModule[]; totalLessons: number;
  publish: boolean; setPublish: (v: boolean) => void;
  ownershipOk: boolean; setOwnershipOk: (v: boolean) => void;
}) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Preview</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {coverUrl && (
            // eslint-disable-next-line jsx-a11y/img-redundant-alt
            <img src={coverUrl} alt="Course cover" className="w-full max-h-56 rounded-md object-cover border border-border" />
          )}
          <h2 className="font-display text-xl font-semibold">{title || "Untitled course"}</h2>
          <div className="flex flex-wrap gap-1.5">
            {subject && <Badge variant="outline">{subject}</Badge>}
            {exam && <Badge variant="outline">{exam}</Badge>}
            {level && <Badge variant="outline">{level}</Badge>}
            <Badge variant="secondary">{modules.length} modules</Badge>
            <Badge variant="secondary">{totalLessons} lessons</Badge>
          </div>
          {description && <p className="text-sm text-muted-foreground whitespace-pre-line">{description}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ListChecks className="size-4" /> Curriculum outline</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {modules.map((m, mi) => (
            <div key={m.id} className="rounded-md border border-border p-3">
              <p className="text-sm font-medium">{mi + 1}. {m.title}</p>
              <ul className="mt-2 space-y-1 pl-4 list-disc marker:text-muted-foreground">
                {m.lessons.map((l) => (
                  <li key={l.id} className="text-sm text-muted-foreground">{l.title}{l.video_url && <span className="ml-1 text-[10px] uppercase tracking-wider text-primary/80">video</span>}</li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-center justify-between pt-6">
          <div>
            <p className="font-medium text-sm">Publish now</p>
            <p className="text-xs text-muted-foreground">Students can discover and enroll. You can also save as draft.</p>
          </div>
          <Switch checked={publish} onCheckedChange={setPublish} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <label htmlFor="c-own" className="flex items-start gap-2 text-xs cursor-pointer">
            <Checkbox id="c-own" className="mt-0.5 shrink-0" checked={ownershipOk} onCheckedChange={(v) => setOwnershipOk(v === true)} />
            <span className="leading-relaxed">{OWNERSHIP_CONFIRMATION_TEXT}</span>
          </label>
        </CardContent>
      </Card>
    </div>
  );
}
