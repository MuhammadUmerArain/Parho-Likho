import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CheckCircle2, ExternalLink, FileText, ListChecks } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { EXAM_DETAILS, getExamDetail, getExamDates, type ExamDetail } from "@/lib/exam-details";

export const Route = createFileRoute("/exams/$examSlug")({
  ssr: false,
  beforeLoad: async ({ params }) => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      throw redirect({ to: "/exam-info/$examSlug", params: { examSlug: params.examSlug }, replace: true });
    }
    throw redirect({ to: "/auth", replace: true });
  },
  loader: ({ params }) => {
    const detail = getExamDetail(params.examSlug);
    if (!detail) throw notFound();
    return { detail };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Entry test not found — Parho Likho" }, { name: "description", content: "This entry test could not be found in the Parho Likho exam guide." }, { property: "og:title", content: "Entry test not found — Parho Likho" }, { property: "og:description", content: "Browse the Parho Likho guide for Pakistani entry tests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
    }
    const d = loaderData.detail;
    const title = `${d.name} — Eligibility, Syllabus & Deadlines`;
    const description = `${d.summary} Eligibility criteria, paper pattern, syllabus links and application deadlines for ${d.name}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: ExamNotFound,
  component: ExamDetailPage,
});

function ExamNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold">Exam not found</h1>
      <p className="mt-3 text-muted-foreground">We don't have a details page for that entry test yet.</p>
      <Button asChild className="mt-6"><Link to="/exams">Browse all exams</Link></Button>
    </div>
  );
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

function ExamDetailPage() {
  const { detail } = Route.useLoaderData() as { detail: ExamDetail };
  
  const dates = getExamDates(detail.exam);
  const others = EXAM_DETAILS.filter((e) => e.slug !== detail.slug).slice(0, 6);

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <Link to="/exams" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All exams
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{detail.exam}</span>
          <span className="text-xs text-muted-foreground">{detail.authority} · {detail.city}</span>
        </div>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">{detail.name}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{detail.summary}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild>
            <a href={detail.officialUrl} target="_blank" rel="noopener noreferrer">
              Official admissions site <ExternalLink className="size-4" />
            </a>
          </Button>
          <Button asChild variant="outline"><Link to="/auth" search={{ mode: "signup" }}>Start preparing free</Link></Button>
        </div>
      </header>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-primary" /> Eligibility</h2>
          <ul className="mt-4 space-y-2.5">
            {detail.eligibility.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
                {item}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold"><ListChecks className="size-4 text-primary" /> Paper pattern</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{detail.pattern}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {detail.subjects.map((s) => (
              <span key={s} className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground">{s}</span>
            ))}
          </div>
        </Card>
      </section>

      <section className="mt-4">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold"><FileText className="size-4 text-primary" /> Syllabus & resources</h2>
          <ul className="mt-4 space-y-2">
            {detail.syllabus.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
                >
                  {s.label} <ExternalLink className="size-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="mt-4">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="size-4 text-primary" /> Application deadlines</h2>
          <p className="mt-1 text-xs text-muted-foreground">Typical windows — confirm exact dates on the official notification.</p>
          <ul className="mt-4 divide-y divide-border/60">
            {detail.deadlines.map((d) => (
              <li key={d.label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                <span className="text-foreground">{d.label}</span>
                <span className="shrink-0 text-muted-foreground">{d.window}</span>
              </li>
            ))}
          </ul>

          {dates.length > 0 && (
            <div className="mt-6 border-t border-border/60 pt-5">
              <h3 className="text-sm font-semibold">Expected test dates</h3>
              <ul className="mt-3 space-y-2">
                {dates.map((d) => (
                  <li key={d.id} className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="text-foreground">{d.title}</span>
                    <span className="shrink-0 text-muted-foreground">{fmt(d.starts_at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold">Other entry tests</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {others.map((e) => (
            <Button key={e.slug} asChild variant="outline" size="sm">
              <Link to="/exams/$examSlug" params={{ examSlug: e.slug }}>{e.exam}</Link>
            </Button>
          ))}
          <Button asChild variant="ghost" size="sm"><Link to="/exams">View all</Link></Button>
        </div>
      </section>
    </div>
  );
}
