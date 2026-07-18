import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  BookOpen, Brain, Calendar, Handshake, LibraryBig, LineChart, ListChecks,
  MessageCircleQuestion, Presentation, ShieldAlert, Sparkles, Video, Zap,
  GraduationCap, CheckCircle2, XCircle, Flag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { ReportDialog } from "@/components/report-dialog";

export const Route = createFileRoute("/_authenticated/guide")({
  component: GuidePage,
  head: () => ({
    meta: [
      { title: "Guide & Rules · Parho Likho" },
      { name: "description", content: "How to use Parho Likho effectively, plus community rules for students and teachers." },
    ],
  }),
});

type Item = { icon: React.ComponentType<{ className?: string }>; title: string; body: string };

const studentTips: Item[] = [
  { icon: LibraryBig, title: "Study Materials", body: "Browse and upload past papers and notes. Search by subject or level; upvote what actually helped you." },
  { icon: BookOpen, title: "Courses", body: "Enroll in verified teacher courses. Complete lessons in order — progress unlocks the next module." },
  { icon: Video, title: "Lectures", body: "Join live Zoom/Meet lectures on time. For missed sessions, use the recording link on the same card." },
  { icon: Brain, title: "AI Mock Tests", body: "Generate 100-MCQ tests for any subject. Attempt in one sitting — analysis is more accurate that way." },
  { icon: LineChart, title: "Analysis", body: "Check weak topics after every test. The heatmap tells you exactly what to revise next." },
  { icon: Sparkles, title: "Study Plan", body: "Generate a 7-day plan tuned to your weaknesses. Regenerate weekly, not daily." },
  { icon: Zap, title: "Quiz Rush", body: "Short, timed quizzes for daily streaks. Great warm-up before a long study block." },
  { icon: MessageCircleQuestion, title: "Doubt Solver", body: "Ask a specific question with context. Vague prompts get vague answers." },
  { icon: Handshake, title: "Mentorship", body: "Request a mentor whose subjects match yours. Introduce yourself in the first message." },
  { icon: Calendar, title: "Calendar & Tasks", body: "Add exam dates and personal deadlines. Use Tasks for daily to-dos; keep the list under 5." },
];

const teacherTips: Item[] = [
  { icon: BookOpen, title: "Build Courses", body: "Use the 3-step wizard: Basics → Curriculum → Review. Keep modules short (5–10 min) for retention." },
  { icon: Presentation, title: "Schedule Lectures", body: "Always attach a valid Zoom/Meet or recording link. Invalid links are auto-rejected and logged." },
  { icon: LibraryBig, title: "Share Materials", body: "Upload original notes and papers. Duplicates are blocked by content hash." },
  { icon: Handshake, title: "Mentorship", body: "Respond to requests within 48 hours. Accept only mentees whose subjects match yours." },
  { icon: Calendar, title: "Calendar", body: "Post lectures and deadlines to the shared calendar so mentees can plan around them." },
  { icon: LineChart, title: "Verified Badge", body: "Complete CV verification to earn the Verified Teacher badge — it materially boosts enrollments." },
];

const studentRules = [
  "No abuse, slurs, or harassment — Roman Urdu and abbreviations are filtered and blocked.",
  "Don't share exam dumps, leaked papers, or copyrighted material.",
  "Attend live lectures on time. Don't spam the chat or interrupt the teacher.",
  "Respect mentors' time — one clear question is better than ten vague ones.",
  "Don't share your account. Personal impersonation leads to permanent ban.",
  "Report inappropriate behavior instead of retaliating.",
];

const teacherRules = [
  "Only teach subjects you're qualified in. Misleading credentials revoke your teacher status.",
  "Never ask mentees for money, personal contact, or off-platform meetings.",
  "Keep all mentorship conversations professional and academic.",
  "Upload only original content or material you have rights to.",
  "Respond to mentees within 48 hours or decline the request.",
  "Report any harassment or misconduct — do not handle it privately.",
];

const consequences = [
  { label: "1st offense", body: "Warning + message blocked." },
  { label: "2nd offense", body: "24-hour messaging suspension." },
  { label: "3rd offense", body: "Account review; possible permanent ban." },
];

function TipCard({ icon: Icon, title, body }: Item) {
  return (
    <div className="flex gap-3 rounded-xl border border-border/60 bg-card/40 p-3.5">
      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-gold text-primary-foreground">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function GuidePage() {
  const isTeacher = useIsTeacher();
  const { data: user } = useCurrentUser();
  const [reportOpen, setReportOpen] = useState(false);
  const defaultTab = isTeacher ? "teacher" : "student";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
      <header className="space-y-2">
        <Badge variant="secondary" className="gap-1"><GraduationCap className="size-3" /> Handbook</Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Guide & Community Rules</h1>
        <p className="text-sm text-muted-foreground">A brief manual for getting the most out of Parho Likho — and the ground rules that keep it useful for everyone.</p>
      </header>

      <Card className="border-destructive/40 bg-destructive/5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-destructive/15 text-destructive">
              <Flag className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Report harassment or a rule violation</div>
              <p className="text-xs text-muted-foreground">Confidential. Attach screenshots or documents — our team reviews every report.</p>
            </div>
          </div>
          <Button variant="destructive" size="sm" className="sm:shrink-0" onClick={() => setReportOpen(true)}>
            <Flag className="mr-1.5 size-4" /> Report an issue
          </Button>
        </CardContent>
      </Card>


      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="student">For Students</TabsTrigger>
          <TabsTrigger value="teacher">For Teachers</TabsTrigger>
        </TabsList>

        <TabsContent value="student" className="mt-4 space-y-5">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">How to use the app</CardTitle></CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {studentTips.map((t) => <TipCard key={t.title} {...t} />)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><ShieldAlert className="size-4 text-destructive" /> Disciplinary rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {studentRules.map((r) => (
                <div key={r} className="flex gap-2 text-sm">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <span>{r}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teacher" className="mt-4 space-y-5">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">How to use the app</CardTitle></CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {teacherTips.map((t) => <TipCard key={t.title} {...t} />)}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><ShieldAlert className="size-4 text-destructive" /> Disciplinary rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {teacherRules.map((r) => (
                <div key={r} className="flex gap-2 text-sm">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <span>{r}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">What happens if rules are broken</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-3">
          {consequences.map((c) => (
            <div key={c.label} className="rounded-xl border border-border/60 bg-card/40 p-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.label}</div>
              <div className="mt-1 text-sm">{c.body}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><CheckCircle2 className="size-4 text-primary" /> Good-citizen checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Keep messages academic and respectful.</div>
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Cite sources when sharing notes.</div>
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Report anything sketchy — Block & Report is in every chat header.</div>
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Show up prepared — for lectures, mentorship, and tests.</div>
        </CardContent>
      </Card>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        reporterId={user?.id}
        category="general"
      />
    </div>
  );
}
