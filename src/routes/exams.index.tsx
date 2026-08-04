import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { GraduationCap, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EXAM_DETAILS } from "@/lib/exam-details";

export const Route = createFileRoute("/exams/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/exam-info", replace: true });
    throw redirect({ to: "/auth", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Pakistani Entry Test Guide — Exams, Eligibility & Deadlines" },
      { name: "description", content: "Eligibility criteria, syllabus links and application deadlines for NED, NUST, GIKI, UET, MDCAT, FAST, PIEAS, IBA, LUMS and more Pakistani university entry tests." },
      { property: "og:title", content: "Pakistani Entry Test Guide — Parho Likho" },
      { property: "og:description", content: "Eligibility, syllabus links and application deadlines for every major Pakistani university entry test." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ExamsIndex,
});

function ExamsIndex() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <GraduationCap className="size-3.5 text-accent" /> Entry test directory
        </span>
        <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight">Pakistani entry tests at a glance</h1>
        <p className="mt-3 text-muted-foreground">
          Eligibility, paper pattern, syllabus links and typical application deadlines for every exam Parho Likho
          supports. Always confirm final dates on the official admission page.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXAM_DETAILS.map((e) => (
          <Card key={e.slug} className="flex h-full flex-col p-6">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{e.exam}</span>
              <span className="truncate text-xs text-muted-foreground">{e.city}</span>
            </div>
            <h2 className="mt-3 font-semibold leading-snug text-foreground">{e.name}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{e.summary}</p>
            <Button asChild variant="outline" className="mt-5 w-full">
              <Link to="/exams/$examSlug" params={{ examSlug: e.slug }}>
                View details <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
