import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/math-text";
import { ArrowLeft, Check, Loader2, Minus, Target, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/attempts/$attemptId")({
  head: () => ({
    meta: [
      { title: "Attempt Review — Parho Likho" },
      { name: "description", content: "Review every question, your answer and the explanation." },
      { property: "og:title", content: "Attempt Review — Parho Likho" },
      { property: "og:description", content: "Review every question, your answer and the explanation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AttemptReviewPage,
});

type Question = {
  question: string;
  options: string[];
  correct_index: number;
  explanation?: string;
};

type Attempt = {
  id: string;
  score: number | null;
  submitted_at: string;
  answers: number[];
  analysis: { summary?: string; weaknesses?: string[]; recommendations?: string[] } | null;
  mock_tests: {
    subject: string;
    topic: string | null;
    difficulty: string;
    questions: Question[];
  } | null;
};

function AttemptReviewPage() {
  const { attemptId } = Route.useParams();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("test_attempts")
        .select(
          "id, score, submitted_at, answers, analysis, mock_tests(subject, topic, difficulty, questions)",
        )
        .eq("id", attemptId)
        .maybeSingle();
      if (!active) return;
      setAttempt((data as unknown as Attempt) ?? null);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Loading attempt…
      </div>
    );
  }

  if (!attempt || !attempt.mock_tests) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <p className="text-sm text-muted-foreground">This attempt could not be found.</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/analysis">
            <ArrowLeft className="mr-1.5 size-4" /> Back to analysis
          </Link>
        </Button>
      </div>
    );
  }

  const test = attempt.mock_tests;
  const questions = (test.questions ?? []) as Question[];
  const answers = (attempt.answers ?? []) as number[];
  const correctCount = questions.filter((q, i) => answers[i] === q.correct_index).length;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/analysis">
            <ArrowLeft className="mr-1.5 size-4" /> Back to analysis
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {test.subject}
            {test.topic ? ` · ${test.topic}` : ""}
          </h1>
          <Badge variant="secondary">{test.difficulty}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {new Date(attempt.submitted_at).toLocaleString()} · {correctCount}/{questions.length} correct
        </p>
        <Badge className="gap-1">
          <Target className="size-3" /> {Number(attempt.score ?? 0).toFixed(0)}%
        </Badge>
      </div>

      {attempt.analysis?.summary ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">AI summary</CardTitle>
            <CardDescription>{attempt.analysis.summary}</CardDescription>
          </CardHeader>
          {(attempt.analysis.weaknesses?.length || attempt.analysis.recommendations?.length) ? (
            <CardContent className="space-y-3 text-sm">
              {attempt.analysis.weaknesses?.length ? (
                <div>
                  <p className="mb-1 font-medium">Weak areas</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {attempt.analysis.weaknesses.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {attempt.analysis.recommendations?.length ? (
                <div>
                  <p className="mb-1 font-medium">Next steps</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {attempt.analysis.recommendations.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y p-0">
          {questions.map((q, i) => {
            const chosen = answers[i] ?? -1;
            const isCorrect = chosen === q.correct_index;
            return (
              <article key={i} className="space-y-4 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-4">
                    <p className="text-[1.0625rem] leading-8">
                      <MathText>{q.question}</MathText>
                    </p>
                    <ul className="space-y-2">
                      {q.options.map((opt, oi) => {
                        const isAnswer = oi === q.correct_index;
                        const isPicked = oi === chosen;
                        return (
                          <li
                            key={oi}
                            className={[
                              "flex items-start gap-3 rounded-lg border p-3 text-[0.95rem] leading-7",
                              isAnswer
                                ? "border-primary/50 bg-primary/5"
                                : isPicked
                                  ? "border-destructive/50 bg-destructive/5"
                                  : "border-transparent",
                            ].join(" ")}
                          >
                            <span className="mt-0.5 font-semibold text-muted-foreground">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            <span className="min-w-0 flex-1">
                              <MathText>{opt}</MathText>
                            </span>
                            {isAnswer ? <Check className="mt-1 size-4 shrink-0 text-primary" /> : null}
                            {isPicked && !isAnswer ? (
                              <X className="mt-1 size-4 shrink-0 text-destructive" />
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {chosen === -1 ? (
                        <Badge variant="outline" className="gap-1">
                          <Minus className="size-3" /> Skipped
                        </Badge>
                      ) : isCorrect ? (
                        <Badge className="gap-1">
                          <Check className="size-3" /> Correct
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <X className="size-3" /> Incorrect
                        </Badge>
                      )}
                    </div>
                    {q.explanation ? (
                      <div className="rounded-lg bg-muted/50 p-3 text-sm leading-7">
                        <span className="font-medium">Why: </span>
                        <MathText>{q.explanation}</MathText>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
