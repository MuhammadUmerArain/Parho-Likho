import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getStudyPlan, generateStudyPlan, type StudyPlan } from "@/lib/study-plan.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Clock, Target, Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/study-plan")({
  head: () => ({ meta: [{ title: "Study Plan \u2014 Parho Likho" }, { name: "description", content: "Create a personalised plan for your exam preparation." }, { property: "og:title", content: "Study Plan \u2014 Parho Likho" }, { property: "og:description", content: "Create a personalised plan for your exam preparation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: StudyPlanPage,
});

function StudyPlanPage() {
  const qc = useQueryClient();
  const getPlan = useServerFn(getStudyPlan);
  const generate = useServerFn(generateStudyPlan);

  const { data: plan, isLoading } = useQuery({
    queryKey: ["study-plan"],
    queryFn: () => getPlan(),
  });

  const mutation = useMutation({
    mutationFn: () => generate({ data: {} }),
    onSuccess: (data) => {
      qc.setQueryData(["study-plan"], data);
      toast.success("Study plan generated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">AI Study Plan</h1>
          <p className="text-muted-foreground text-sm">A personalized 7-day plan based on your performance and target exam.</p>
        </div>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          {plan ? "Regenerate plan" : "Generate plan"}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-6 animate-fade-in">
          <Card><CardContent className="p-6 space-y-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </CardContent></Card>
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="p-6 space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent></Card>
            ))}
          </div>
        </div>
      ) : !plan ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <Sparkles className="h-10 w-10 mx-auto text-primary" />
            <p className="text-muted-foreground">No study plan yet. Generate one tailored to your recent mock tests and target exam.</p>
          </CardContent>
        </Card>
      ) : (
        <PlanView plan={plan} />
      )}
    </div>
  );
}

function PlanView({ plan }: { plan: StudyPlan }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-lg">Overview</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">{plan.summary}</p>
          {plan.weekly_goals.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-sm font-medium"><Target className="h-4 w-4" /> Weekly goals</div>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                {plan.weekly_goals.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">Generated {new Date(plan.generated_at).toLocaleString()}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {plan.days.map((d, i) => (
          <Card key={i}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{d.day}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">{d.focus}</p>
                </div>
                <Badge variant="secondary" className="shrink-0"><Clock className="h-3 w-3 mr-1" />{d.duration_minutes}m</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {d.tasks.map((t, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="text-primary">•</span><span>{t}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {plan.recommendations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Lightbulb className="h-5 w-5" /> Recommendations</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              {plan.recommendations.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
