import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { generateQuizGame, type QuizQuestion } from "@/lib/quiz.functions";
import { SUBJECTS, LEVELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Loader2, Trophy, Zap, Flame, CheckCircle2, XCircle, Timer, RotateCcw, Sparkles, Globe2, Medal, Crown } from "lucide-react";

export const Route = createFileRoute("/_authenticated/quiz")({
  head: () => ({ meta: [{ title: "Quiz Game \u2014 Parho Likho" }, { name: "description", content: "Test your exam knowledge with subject quizzes." }, { property: "og:title", content: "Quiz Game \u2014 Parho Likho" }, { property: "og:description", content: "Test your exam knowledge with subject quizzes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: QuizGame,
});


const PER_Q_SECONDS = 15;
const BASE_POINTS = 100;
const DAILY_LIMIT = 5;

type Phase = "setup" | "loading" | "playing" | "done";

function QuizGame() {
  const runGen = useServerFn(generateQuizGame);
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<Phase>("setup");
  const [subject, setSubject] = useState<string>("Maths");
  const [difficulty, setDifficulty] = useState<string>("Intermediate");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qi, setQi] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [timeLeft, setTimeLeft] = useState(PER_Q_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastGain, setLastGain] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);


  const q = questions[qi];

  const clearTick = () => { if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; } };

  useEffect(() => () => clearTick(), []);

  const { data: todayCount = 0, refetch: refetchTodayCount } = useQuery({
    queryKey: ["quiz-today-count", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const { count, error } = await supabase
        .from("quiz_scores")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .gte("created_at", start.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });
  const remaining = Math.max(0, DAILY_LIMIT - todayCount);
  const limitReached = remaining === 0;

  const start = async () => {
    if (limitReached) {
      toast.error(`Daily limit reached (${DAILY_LIMIT}/day). Come back tomorrow!`);
      return;
    }
    setPhase("loading");
    try {
      const { questions: qs } = await runGen({ data: { subject, difficulty, count: 10 } });
      setQuestions(qs);
      setQi(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
      setChosen(null); setLocked(false); setLastGain(null); setSubmitted(false);
      setTimeLeft(PER_Q_SECONDS);
      setPhase("playing");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to start quiz");
      setPhase("setup");
    }
  };

  const submitScore = async (finalScore: number, finalCorrect: number, finalBestStreak: number) => {
    if (submitted || !user) return;
    setSubmitted(true);
    const total = questions.length;
    const accuracy = total > 0 ? Math.round((finalCorrect / total) * 100) : 0;
    const { error } = await supabase.from("quiz_scores").insert({
      user_id: user.id,
      subject, difficulty,
      score: finalScore,
      correct_count: finalCorrect,
      total_questions: total,
      best_streak: finalBestStreak,
      accuracy,
    });
    if (error) toast.error("Couldn't post score to leaderboard");
    else {
      qc.invalidateQueries({ queryKey: ["quiz-leaderboard"] });
      refetchTodayCount();
    }
  };


  useEffect(() => {
    if (phase !== "playing" || locked) return;
    clearTick();
    setTimeLeft(PER_Q_SECONDS);
    tickRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearTick();
          handleLock(null, 0);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return clearTick;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, qi]);

  const handleLock = (pick: number | null, timeAtLock: number) => {
    if (locked) return;
    clearTick();
    setLocked(true);
    setChosen(pick);
    const isCorrect = pick !== null && pick === q.correct_index;
    if (isCorrect) {
      const timeBonus = Math.round((timeAtLock / PER_Q_SECONDS) * 50);
      const streakBonus = streak * 20;
      const gained = BASE_POINTS + timeBonus + streakBonus;
      setScore((s) => s + gained);
      setLastGain(gained);
      setStreak((s) => {
        const ns = s + 1;
        setBestStreak((b) => Math.max(b, ns));
        return ns;
      });
      setCorrectCount((c) => c + 1);
    } else {
      setStreak(0);
      setLastGain(null);
    }
  };

  const choose = (i: number) => {
    if (locked) return;
    handleLock(i, timeLeft);
  };

  const next = () => {
    if (qi + 1 >= questions.length) {
      setPhase("done");
      void submitScore(score, correctCount, bestStreak);
      return;
    }
    setQi((i) => i + 1);
    setChosen(null);
    setLocked(false);
    setLastGain(null);
  };


  // ---------- SETUP ----------
  if (phase === "setup" || phase === "loading") {
    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <div className="inline-flex size-14 items-center justify-center rounded-2xl bg-gradient-gold shadow-gold">
            <Zap className="size-7 text-primary-foreground" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Quiz Rush</h1>
          <p className="text-muted-foreground">10 rapid-fire questions · 15s each · streak bonuses</p>
          <Badge variant={limitReached ? "destructive" : "outline"} className="mt-1">
            {remaining} / {DAILY_LIMIT} quizzes left today
          </Badge>
        </div>

        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle>Pick your challenge</CardTitle>
            <CardDescription>Faster answers and streaks earn more points.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 text-center text-xs">
              <div className="rounded-lg border p-3">
                <div className="font-display text-lg font-bold">+100</div>
                <div className="text-muted-foreground">per correct</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="font-display text-lg font-bold">+50</div>
                <div className="text-muted-foreground">speed bonus</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="font-display text-lg font-bold">+20/🔥</div>
                <div className="text-muted-foreground">streak bonus</div>
              </div>
            </div>

            <Button onClick={start} disabled={phase === "loading" || limitReached} className="w-full" size="lg">
              {phase === "loading" ? (
                <><Loader2 className="mr-2 size-4 animate-spin" /> Generating questions…</>
              ) : limitReached ? (
                <>Daily limit reached — try again tomorrow</>
              ) : (
                <><Sparkles className="mr-2 size-4" /> Start Quiz</>
              )}
            </Button>
          </CardContent>
        </Card>

        <QuizLeaderboard currentUserId={user?.id ?? null} />
      </div>
    );
  }


  // ---------- DONE ----------
  if (phase === "done") {
    const total = questions.length;
    const accuracy = Math.round((correctCount / total) * 100);
    const rank =
      score >= 1200 ? { label: "Legendary", tone: "bg-gradient-gold text-primary-foreground" } :
      score >= 800 ? { label: "Master", tone: "bg-primary text-primary-foreground" } :
      score >= 500 ? { label: "Sharp", tone: "bg-accent text-accent-foreground" } :
      { label: "Keep going", tone: "bg-muted text-foreground" };

    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
        <Card className="shadow-elegant overflow-hidden">
          <div className="bg-gradient-hero p-8 text-center text-primary-foreground">
            <Trophy className="mx-auto size-14" />
            <div className="mt-3 font-display text-5xl font-bold">{score}</div>
            <div className="mt-1 text-sm opacity-90">points earned</div>
            <Badge className={`mt-4 ${rank.tone}`}>{rank.label}</Badge>
          </div>
          <CardContent className="grid grid-cols-3 gap-3 p-6 text-center">
            <div className="rounded-xl border p-4">
              <div className="font-display text-2xl font-bold">{correctCount}/{total}</div>
              <div className="text-xs text-muted-foreground">correct</div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="font-display text-2xl font-bold">{accuracy}%</div>
              <div className="text-xs text-muted-foreground">accuracy</div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="font-display text-2xl font-bold flex items-center justify-center gap-1">
                <Flame className="size-5 text-orange-500" />{bestStreak}
              </div>
              <div className="text-xs text-muted-foreground">best streak</div>
            </div>
          </CardContent>
          <div className="flex gap-3 p-6 pt-0">
            <Button variant="outline" className="flex-1" onClick={() => setPhase("setup")}>
              <RotateCcw className="mr-2 size-4" /> Change subject
            </Button>
            <Button className="flex-1" onClick={start} disabled={limitReached}>
              <Zap className="mr-2 size-4" /> {limitReached ? "Limit reached" : "Play again"}
            </Button>
          </div>
        </Card>

        <QuizLeaderboard currentUserId={user?.id ?? null} />
      </div>
    );
  }


  // ---------- PLAYING ----------
  const timePct = (timeLeft / PER_Q_SECONDS) * 100;
  const timerTone = timeLeft <= 5 ? "text-destructive" : timeLeft <= 10 ? "text-orange-500" : "text-primary";

  return (
    <div className="mx-auto max-w-2xl space-y-4 animate-fade-in">
      {/* HUD */}
      <div className="flex items-center justify-between gap-3">
        <Badge variant="outline" className="text-sm">Q {qi + 1} / {questions.length}</Badge>
        <div className="flex items-center gap-3">
          {streak > 0 && (
            <div className="flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-1 text-sm font-semibold text-orange-500">
              <Flame className="size-4" />{streak}
            </div>
          )}
          <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            <Trophy className="size-4" />{score}
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="space-y-1">
        <div className={`flex items-center justify-between text-sm font-semibold ${timerTone}`}>
          <span className="flex items-center gap-1"><Timer className="size-4" /> Time</span>
          <span>{timeLeft}s</span>
        </div>
        <Progress value={timePct} className="h-2" />
      </div>

      <Card className="shadow-elegant">
        <CardHeader>
          <CardTitle className="text-lg leading-snug">{q.question}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {q.options.map((opt, i) => {
            const isCorrect = i === q.correct_index;
            const isChosen = i === chosen;
            let cls = "border-border hover:bg-accent/50";
            if (locked) {
              if (isCorrect) cls = "border-emerald-500 bg-emerald-500/10 text-foreground";
              else if (isChosen) cls = "border-destructive bg-destructive/10 text-foreground";
              else cls = "border-border opacity-60";
            } else if (isChosen) {
              cls = "border-primary bg-primary/5";
            }
            return (
              <button
                key={i}
                disabled={locked}
                onClick={() => choose(i)}
                className={`w-full rounded-xl border-2 px-4 py-3 text-left transition-all ${cls} disabled:cursor-not-allowed`}
              >
                <div className="flex items-center gap-3">
                  <div className="grid size-7 shrink-0 place-items-center rounded-lg border font-display text-sm font-bold">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <span className="flex-1 text-sm">{opt}</span>
                  {locked && isCorrect && <CheckCircle2 className="size-5 text-emerald-500" />}
                  {locked && isChosen && !isCorrect && <XCircle className="size-5 text-destructive" />}
                </div>
              </button>
            );
          })}

          {locked && (
            <div className="mt-3 rounded-lg border bg-muted/40 p-3 text-sm animate-fade-in">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold">
                  {chosen === q.correct_index ? "Correct!" : chosen === null ? "Time's up" : "Not quite"}
                </div>
                {lastGain !== null && (
                  <Badge className="bg-gradient-gold text-primary-foreground">+{lastGain}</Badge>
                )}
              </div>
              <p className="mt-1 text-muted-foreground">{q.explanation}</p>
              <Button onClick={next} className="mt-3 w-full">
                {qi + 1 >= questions.length ? "See results" : "Next question"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* -------------------- Quiz Leaderboard -------------------- */

type QuizRow = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  plays: number;
  best_score: number;
  avg_score: number;
  best_streak: number;
};

function QuizLeaderboard({ currentUserId }: { currentUserId: string | null }) {
  const [period, setPeriod] = useState<"weekly" | "all">("weekly");

  const { data, isLoading } = useQuery({
    queryKey: ["quiz-leaderboard", period],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_quiz_leaderboard", { p_period: period, p_limit: 10 });
      if (error) throw error;
      return (data ?? []) as QuizRow[];
    },
  });

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe2 className="size-5 text-primary" /> Global Quiz Leaderboard
          </CardTitle>
          <Tabs value={period} onValueChange={(v) => setPeriod(v as "weekly" | "all")}>
            <TabsList className="h-8">
              <TabsTrigger value="weekly" className="text-xs">This week</TabsTrigger>
              <TabsTrigger value="all" className="text-xs">All-time</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <CardDescription>Top players by best single-game score.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)
        ) : !data || data.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No scores yet — be the first to play!
          </p>
        ) : (
          data.map((row, i) => {
            const isMe = row.user_id === currentUserId;
            const rankIcon =
              i === 0 ? <Crown className="size-4 text-yellow-500" /> :
              i === 1 ? <Medal className="size-4 text-slate-400" /> :
              i === 2 ? <Medal className="size-4 text-amber-700" /> : null;
            return (
              <div
                key={row.user_id}
                className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors ${
                  isMe ? "border-primary bg-primary/5" : "border-border"
                }`}
              >
                <div className="grid size-8 shrink-0 place-items-center rounded-lg border font-display text-sm font-bold">
                  {rankIcon ?? i + 1}
                </div>
                <Avatar className="size-8">
                  <AvatarImage src={row.avatar_url ?? undefined} />
                  <AvatarFallback>{row.full_name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {row.full_name}{isMe && <span className="ml-1.5 text-xs text-primary">(you)</span>}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{row.plays} play{row.plays === 1 ? "" : "s"}</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5"><Flame className="size-3 text-orange-500" />{row.best_streak}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-base font-bold text-primary">{row.best_score}</div>
                  <div className="text-[10px] text-muted-foreground">avg {row.avg_score}</div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

