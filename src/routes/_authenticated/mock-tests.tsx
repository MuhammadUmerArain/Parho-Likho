import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SUBJECTS, LEVELS, EXAMS } from "@/lib/constants";
import { generateMockTest, submitMockTest } from "@/lib/mock-tests.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Loader2, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { MathText } from "@/components/math-text";

type Question = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};
type MockTest = {
  id: string;
  subject: string;
  topic: string | null;
  difficulty: string;
  questions: Question[];
  created_at: string;
};
type Attempt = {
  id: string;
  test_id: string;
  score: number;
  analysis: {
    summary?: string;
    strengths?: string[];
    weaknesses?: string[];
    recommendations?: string[];
    per_question?: Array<{
      question: string;
      chosen: number;
      correct_index: number;
      is_correct: boolean;
      explanation: string;
    }>;
  } | null;
  submitted_at: string;
};

export const Route = createFileRoute("/_authenticated/mock-tests")({
  head: () => ({ meta: [{ title: "AI Mock Tests \u2014 Parho Likho" }, { name: "description", content: "Practice personalised mock tests for Pakistani competitive exams." }, { property: "og:title", content: "AI Mock Tests \u2014 Parho Likho" }, { property: "og:description", content: "Practice personalised mock tests for Pakistani competitive exams." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: MockTestsPage,
});

function MockTestsPage() {
  const generate = useServerFn(generateMockTest);
  const submit = useServerFn(submitMockTest);

  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<string>(LEVELS[1]);
  const [exam, setExam] = useState<string>("");
  const [count, setCount] = useState(8);

  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<Attempt | null>(null);

  const [history, setHistory] = useState<
    Array<MockTest & { attempts: Attempt[] }>
  >([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadHistory = async () => {
    setLoadingHistory(true);
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id;
    if (!uid) return;
    const { data: tests } = await supabase
      .from("mock_tests")
      .select("id, subject, topic, difficulty, questions, created_at")
      .eq("student_id", uid)
      .order("created_at", { ascending: false })
      .limit(20);
    const { data: attempts } = await supabase
      .from("test_attempts")
      .select("id, test_id, score, analysis, submitted_at")
      .eq("student_id", uid)
      .order("submitted_at", { ascending: false });
    const map = new Map<string, Attempt[]>();
    (attempts ?? []).forEach((a) => {
      const list = map.get(a.test_id) ?? [];
      list.push(a as unknown as Attempt);
      map.set(a.test_id, list);
    });
    setHistory(
      ((tests ?? []) as unknown as MockTest[]).map((t) => ({
        ...t,
        attempts: map.get(t.id) ?? [],
      })),
    );
    setLoadingHistory(false);
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleGenerate = async () => {
    setCreating(true);
    try {
      const test = (await generate({
        data: { subject, topic, difficulty, exam, count },
      })) as MockTest;
      setActiveTest(test);
      setAnswers(new Array(test.questions.length).fill(-1));
      setResult(null);
      toast.success("Mock test generated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to generate test");
    } finally {
      setCreating(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeTest) return;
    setSubmitting(true);
    try {
      const attempt = (await submit({
        data: { testId: activeTest.id, answers },
      })) as Attempt;
      setResult(attempt);
      toast.success(`Scored ${attempt.score}%`);
      void loadHistory();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const answered = useMemo(
    () => answers.filter((a) => a >= 0).length,
    [answers],
  );

  const openPastTest = (t: MockTest) => {
    setActiveTest(t);
    setAnswers(new Array(t.questions.length).fill(-1));
    setResult(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">AI Mock Tests</h1>
        <p className="text-muted-foreground">
          Generate personalized MCQ tests, get instant grading and AI analysis.
        </p>
      </header>

      {!activeTest && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              New mock test
            </CardTitle>
            <CardDescription>
              Pick a subject, topic and difficulty — we'll generate the questions.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target exam (optional)</Label>
              <Select value={exam || "none"} onValueChange={(v) => setExam(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {EXAMS.map((e) => (
                    <SelectItem key={e} value={e}>{e}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Number of questions</Label>
              <Input
                type="number"
                min={3}
                max={100}
                value={count}
                onChange={(e) => setCount(Math.max(3, Math.min(100, Number(e.target.value) || 10)))}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Topic (optional)</Label>
              <Input
                placeholder="e.g. Trigonometry, Kinematics, Cell biology"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Button onClick={handleGenerate} disabled={creating} className="w-full md:w-auto">
                {creating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating…</> : <>Generate test</>}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTest && !result && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>{activeTest.subject}{activeTest.topic ? ` · ${activeTest.topic}` : ""}</CardTitle>
              <CardDescription>
                {activeTest.difficulty} · {activeTest.questions.length} questions · {answered}/{activeTest.questions.length} answered
              </CardDescription>
            </div>
            <Button variant="ghost" onClick={() => { setActiveTest(null); setResult(null); }}>Cancel</Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="mx-auto w-full max-w-2xl divide-y divide-border/70">
              {activeTest.questions.map((q, i) => (
                <div key={i} className="space-y-4 py-6 first:pt-0">
                  <p className="text-[1.0625rem] leading-8 tracking-[0.01em] sm:text-lg sm:leading-9">
                    <span className="mr-2 font-semibold text-primary">{i + 1}.</span>
                    <MathText>{q.question}</MathText>
                  </p>
                  <RadioGroup
                    className="gap-1"
                    value={answers[i] >= 0 ? String(answers[i]) : ""}
                    onValueChange={(v) => {
                      const next = [...answers];
                      next[i] = Number(v);
                      setAnswers(next);
                    }}
                  >
                    {q.options.map((opt, j) => (
                      <Label
                        key={j}
                        htmlFor={`q${i}-o${j}`}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-base font-normal leading-7 transition-colors hover:bg-muted/60 ${answers[i] === j ? "bg-muted" : ""}`}
                      >
                        <RadioGroupItem value={String(j)} id={`q${i}-o${j}`} className="mt-1.5 shrink-0" />
                        <span className="font-medium text-muted-foreground">{String.fromCharCode(65 + j)}.</span>
                        <MathText className="min-w-0 flex-1">{opt}</MathText>
                      </Label>
                    ))}
                  </RadioGroup>
                </div>
              ))}
            </div>
            <Button onClick={handleSubmit} disabled={submitting} className="w-full md:w-auto">
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Grading…</> : "Submit test"}
            </Button>
          </CardContent>

        </Card>
      )}

      {activeTest && result && (
        <Card>
          <CardHeader>
            <CardTitle>Result: {result.score}%</CardTitle>
            <CardDescription>{activeTest.subject}{activeTest.topic ? ` · ${activeTest.topic}` : ""} · {activeTest.difficulty}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {result.analysis?.summary && (
              <p className="rounded-md bg-muted p-4 text-sm">{result.analysis.summary}</p>
            )}
            <div className="grid gap-4 md:grid-cols-3">
              <AnalysisList title="Strengths" items={result.analysis?.strengths} tone="success" />
              <AnalysisList title="Weaknesses" items={result.analysis?.weaknesses} tone="warn" />
              <AnalysisList title="Recommendations" items={result.analysis?.recommendations} tone="info" />
            </div>
            <div className="mx-auto w-full max-w-2xl divide-y divide-border/70">
              {activeTest.questions.map((q, i) => {
                const chosen = answers[i];
                const correct = chosen === q.correct_index;
                return (
                  <div key={i} className="py-5 first:pt-0">
                    <div className="flex items-start gap-3">
                      {correct ? (
                        <CheckCircle2 className="mt-1.5 h-4 w-4 shrink-0 text-primary" />
                      ) : (
                        <XCircle className="mt-1.5 h-4 w-4 shrink-0 text-destructive" />
                      )}
                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="text-[1.0625rem] leading-8">
                          <span className="mr-2 font-semibold text-primary">{i + 1}.</span>
                          <MathText>{q.question}</MathText>
                        </p>
                        <p className="text-base leading-7 text-muted-foreground">
                          Your answer: <MathText className="text-foreground">{chosen >= 0 ? q.options[chosen] : "skipped"}</MathText>
                        </p>
                        {!correct && (
                          <p className="text-base leading-7 text-muted-foreground">
                            Correct: <MathText className="font-medium text-foreground">{q.options[q.correct_index]}</MathText>
                          </p>
                        )}
                        {q.explanation && (
                          <p className="border-l-2 border-border pl-3 text-[0.9375rem] leading-7 text-muted-foreground">
                            <MathText>{q.explanation}</MathText>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <Button onClick={() => { setActiveTest(null); setResult(null); }}>Done</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!activeTest && (
        <Card>
          <CardHeader>
            <CardTitle>Recent tests</CardTitle>
            <CardDescription>Retake a test or review your last attempt.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingHistory ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : history.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tests yet. Generate one above.</p>
            ) : (
              <div className="space-y-2">
                {history.map((t) => {
                  const best = t.attempts.reduce<number | null>(
                    (m, a) => (m === null || a.score > m ? a.score : m),
                    null,
                  );
                  return (
                    <div key={t.id} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="font-medium">{t.subject}{t.topic ? ` · ${t.topic}` : ""}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.difficulty} · {t.questions.length} Qs · {new Date(t.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {best !== null && <Badge variant="secondary">Best {best}%</Badge>}
                        <Button size="sm" variant="outline" onClick={() => openPastTest(t)}>
                          {t.attempts.length ? "Retake" : "Take"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AnalysisList({
  title,
  items,
  tone,
}: {
  title: string;
  items?: string[];
  tone: "success" | "warn" | "info";
}) {
  const color =
    tone === "success"
      ? "text-green-700"
      : tone === "warn"
        ? "text-amber-700"
        : "text-primary";
  return (
    <div className="rounded-lg border p-4">
      <p className={`mb-2 text-sm font-semibold ${color}`}>{title}</p>
      {items && items.length > 0 ? (
        <ul className="space-y-1 text-sm text-muted-foreground list-disc pl-4">
          {items.map((it, i) => <li key={i}>{it}</li>)}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">—</p>
      )}
    </div>
  );
}
