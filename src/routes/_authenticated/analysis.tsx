import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { generateOverallAnalysis } from "@/lib/analysis.functions";
import { Loader2, Sparkles, TrendingUp, TrendingDown, Target } from "lucide-react";
import { toast } from "sonner";

type Attempt = {
  id: string;
  test_id: string;
  score: number;
  submitted_at: string;
  analysis: {
    summary?: string;
    strengths?: string[];
    weaknesses?: string[];
    recommendations?: string[];
  } | null;
  mock_tests: {
    subject: string;
    topic: string | null;
    difficulty: string;
  } | null;
};

type Overall = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
};

export const Route = createFileRoute("/_authenticated/analysis")({
  head: () => ({ meta: [{ title: "Performance Analysis \u2014 Parho Likho" }, { name: "description", content: "Review mock-test strengths, weaknesses and progress." }, { property: "og:title", content: "Performance Analysis \u2014 Parho Likho" }, { property: "og:description", content: "Review mock-test strengths, weaknesses and progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AnalysisPage,
});

function AnalysisPage() {
  const runAnalysis = useServerFn(generateOverallAnalysis);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [overall, setOverall] = useState<Overall | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) return;
      const { data } = await supabase
        .from("test_attempts")
        .select("id, test_id, score, submitted_at, analysis, mock_tests(subject, topic, difficulty)")
        .eq("student_id", uid)
        .order("submitted_at", { ascending: false })
        .limit(100);
      setAttempts((data ?? []) as unknown as Attempt[]);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    if (!attempts.length) return null;
    const total = attempts.length;
    const avg = attempts.reduce((s, a) => s + Number(a.score), 0) / total;
    const best = Math.max(...attempts.map((a) => Number(a.score)));
    const bySubject = new Map<string, { count: number; sum: number }>();
    attempts.forEach((a) => {
      const s = a.mock_tests?.subject ?? "Unknown";
      const cur = bySubject.get(s) ?? { count: 0, sum: 0 };
      cur.count += 1;
      cur.sum += Number(a.score);
      bySubject.set(s, cur);
    });
    const subjects = Array.from(bySubject.entries())
      .map(([subject, v]) => ({ subject, count: v.count, avg: v.sum / v.count }))
      .sort((a, b) => b.avg - a.avg);
    // Trend: last 5 vs previous 5
    const recent = attempts.slice(0, 5);
    const prev = attempts.slice(5, 10);
    const recentAvg = recent.length ? recent.reduce((s, a) => s + Number(a.score), 0) / recent.length : 0;
    const prevAvg = prev.length ? prev.reduce((s, a) => s + Number(a.score), 0) / prev.length : recentAvg;
    const trend = recentAvg - prevAvg;
    return { total, avg, best, subjects, trend, recentAvg };
  }, [attempts]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = (await runAnalysis({ data: {} })) as Overall;
      setOverall(result);
      toast.success("Analysis generated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to analyze");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Performance Analysis</h1>
        <p className="text-muted-foreground">AI-driven insights across all your mock tests.</p>
      </header>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !stats ? (
        <Card>
          <CardHeader>
            <CardTitle>No data yet</CardTitle>
            <CardDescription>
              Take a mock test to unlock performance analysis.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Attempts" value={String(stats.total)} />
            <StatCard label="Average score" value={`${stats.avg.toFixed(1)}%`} />
            <StatCard label="Best score" value={`${stats.best.toFixed(0)}%`} />
            <StatCard
              label="Recent trend"
              value={`${stats.trend >= 0 ? "+" : ""}${stats.trend.toFixed(1)}%`}
              icon={stats.trend >= 0 ? <TrendingUp className="h-4 w-4 text-green-600" /> : <TrendingDown className="h-4 w-4 text-red-600" />}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Mastery by subject</CardTitle>
              <CardDescription>Average score across attempts per subject.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats.subjects.map((s) => (
                <div key={s.subject} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{s.subject}</span>
                    <span className="text-muted-foreground">
                      {s.avg.toFixed(0)}% · {s.count} {s.count === 1 ? "attempt" : "attempts"}
                    </span>
                  </div>
                  <Progress value={s.avg} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  AI insights
                </CardTitle>
                <CardDescription>
                  Generate an overall analysis with strengths, weaknesses and next steps.
                </CardDescription>
              </div>
              <Button onClick={handleGenerate} disabled={generating}>
                {generating ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analyzing…</>
                ) : overall ? "Regenerate" : "Generate"}
              </Button>
            </CardHeader>
            {overall && (
              <CardContent className="space-y-4">
                <p className="rounded-md bg-muted p-4 text-sm">{overall.summary}</p>
                <div className="grid gap-4 md:grid-cols-3">
                  <InsightList title="Strengths" items={overall.strengths} tone="success" />
                  <InsightList title="Weaknesses" items={overall.weaknesses} tone="warn" />
                  <InsightList title="Recommendations" items={overall.recommendations} tone="info" />
                </div>
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent attempts</CardTitle>
              <CardDescription>Your last {Math.min(10, attempts.length)} test results.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {attempts.slice(0, 10).map((a) => (
                <Link
                  key={a.id}
                  to="/attempts/$attemptId"
                  params={{ attemptId: a.id }}
                  className="flex items-center justify-between rounded-md border p-3 text-sm transition-colors hover:bg-muted/60"
                >
                  <div>
                    <p className="font-medium">
                      {a.mock_tests?.subject ?? "Test"}
                      {a.mock_tests?.topic ? ` · ${a.mock_tests.topic}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.mock_tests?.difficulty} · {new Date(a.submitted_at).toLocaleDateString()} · Review answers
                    </p>
                  </div>
                  <Badge variant={Number(a.score) >= 70 ? "default" : "secondary"}>
                    <Target className="mr-1 h-3 w-3" />
                    {Number(a.score).toFixed(0)}%
                  </Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{label}</p>
          {icon}
        </div>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function InsightList({ title, items, tone }: { title: string; items: string[]; tone: "success" | "warn" | "info" }) {
  const color = tone === "success" ? "text-green-700" : tone === "warn" ? "text-amber-700" : "text-primary";
  return (
    <div className="rounded-lg border p-4">
      <p className={`mb-2 text-sm font-semibold ${color}`}>{title}</p>
      {items.length ? (
        <ul className="space-y-1 text-sm text-muted-foreground list-disc pl-4">
          {items.map((it, i) => <li key={i}>{it}</li>)}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">—</p>
      )}
    </div>
  );
}
