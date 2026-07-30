import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Brain, Calendar, LibraryBig, LineChart, ListChecks,
  MessageCircleQuestion, ShieldAlert, Sparkles, Video, Zap,
  GraduationCap, CheckCircle2, XCircle, Flag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { ReportDialog } from "@/components/report-dialog";

export const Route = createFileRoute("/_authenticated/guide")({
  component: GuidePage,
  head: () => ({
    meta: [
      { title: "Guide & Rules · Parho Likho" },
      { name: "description", content: "How to use Parho Likho effectively, plus community rules for students." },
    ],
  }),
});

type Item = { icon: React.ComponentType<{ className?: string }>; title: string; body: string };

type Section = { label: string; items: Item[] };

const guideSections: Section[] = [
  {
    label: "Overview",
    items: [
      { icon: LineChart, title: "Dashboard & Analysis", body: "Start here every day. The dashboard shows your streak and next actions; Analysis breaks down accuracy by subject and topic after each test." },
    ],
  },
  {
    label: "Learn",
    items: [
      { icon: LibraryBig, title: "Study Materials", body: "Browse and upload past papers and notes. Search by subject or level, and only upload material you own or are allowed to share." },
      { icon: Video, title: "Lectures", body: "A personalised video feed, not a course list. Tap \"Find my lectures\" and the AI reads your last mock-test attempts — weak areas and wrongly answered topics — then returns a prioritised list (high / medium / low) of topics to fix, each with a one-tap YouTube search for focused video lectures. Attempt at least one mock test first, otherwise there is no data to work with. Re-run it after every few tests so the list stays current, and start from the high-priority topics." },
    ],
  },
  {
    label: "Practice",
    items: [
      { icon: Brain, title: "AI Mock Tests", body: "Generate up to 100-MCQ tests for any subject. Attempt in one sitting — the analysis is far more accurate that way." },
      { icon: Zap, title: "Quiz Rush", body: "Short, timed quizzes for daily streaks. A great warm-up before a long study block." },
      { icon: MessageCircleQuestion, title: "Doubt Solver", body: "Ask one specific question with context. Vague prompts get vague answers." },
    ],
  },
  {
    label: "Plan",
    items: [
      { icon: Sparkles, title: "Study Plan", body: "Generate a 7-day plan tuned to your weaknesses. Regenerate weekly, not daily." },
      { icon: Calendar, title: "Calendar", body: "Add exam dates, deadlines and study sessions so nothing sneaks up on you." },
      { icon: ListChecks, title: "Tasks", body: "Daily to-dos and reminders. Keep the list under five items so it stays realistic." },
    ],
  },
];

const bestPractice = [
  "Test first, then study: run a mock test, read the Analysis, then let Lectures and Study Plan point you at the gaps.",
  "Review every wrong answer before generating a new test.",
  "Keep one weak topic as your focus for the week instead of jumping between subjects.",
  "Update your Calendar with real exam dates — the study plan uses them.",
];

const studentRules = [
  "No abuse, slurs, or harassment — English and Roman Urdu words, phrases and abbreviations are filtered and blocked.",
  "Don't upload exam dumps, leaked papers, or copyrighted material you don't own.",
  "Confirm ownership honestly on every upload; false confirmations are grounds for removal.",
  "Ask clear questions — one specific question beats ten vague ones.",
  "Don't share your account, and never impersonate another person.",
  "Report inappropriate content or behaviour instead of retaliating.",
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
  const { data: user } = useCurrentUser();
  const [reportOpen, setReportOpen] = useState(false);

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


      <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">How to use the app</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              {guideSections.map((section) => (
                <div key={section.label}>
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{section.label}</div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {section.items.map((t) => <TipCard key={t.title} {...t} />)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Get the most out of it</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {bestPractice.map((b) => (
                <div key={b} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{b}</span>
                </div>
              ))}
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
      </div>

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
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Report anything that looks off using the report button above.</div>
          <div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Show up prepared — for lectures and tests.</div>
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
