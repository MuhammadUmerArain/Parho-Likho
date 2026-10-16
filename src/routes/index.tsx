import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

import logoAsset from "@/assets/parho-likho-logo-2.png.asset.json";
import markAsset from "@/assets/parho-likho-mark.png.asset.json";
import { BookOpen, Brain, Calendar as CalendarIcon, GraduationCap, Sparkles, Users, LineChart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EXAM_DETAILS } from "@/lib/exam-details";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parho Likho — AI-powered exam prep for students" },
      { name: "description", content: "Share study materials, take AI-generated mock tests with personalized analysis and study plans, join live lectures, and stay on track with a smart calendar." },
      { property: "og:title", content: "Parho Likho — AI-powered exam prep for students" },
      { property: "og:description", content: "Prepare for Pakistani exams with study materials, AI mock tests, personalized analysis and recommended YouTube lectures." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LandingPage,
});

const features = [
  { icon: Brain, title: "AI Mock Tests", body: "Generate tests tuned to your subject, topic, and level. Instant grading with per-topic mastery scoring." },
  { icon: LineChart, title: "AI Analysis", body: "Every attempt is broken down into strengths, weaknesses, and a clear improvement roadmap." },
  { icon: Sparkles, title: "Personalized Study Plans", body: "A weekly plan built from your recent performance and target exam — updated as you learn." },
  { icon: BookOpen, title: "Study Material Exchange", body: "Upload and access past papers, notes, and revision guides shared by fellow students." },
  { icon: GraduationCap, title: "Live & Recorded Lectures", body: "Join scheduled classes and revisit recorded sessions from one focused learning view." },
  { icon: CalendarIcon, title: "Calendar & Tasks", body: "Track exams, deadlines, lectures and study sessions in one calendar with a task queue." },
  { icon: Users, title: "Built for students", body: "One focused student dashboard — materials, tests, analysis, and planning together." },
];

const reviews = [
  { name: "Ayesha Khan", role: "MDCAT ki tayyari karne wali, Karachi", rating: 5, body: "AI mock tests asal paper se bhi zyada realistic hain. Har attempt ke baad weak topics ki breakdown ne mujhe bohat se weeks bachaye." },
  { name: "Hamza Riaz", role: "NUST entry test, Islamabad", rating: 5, body: "Ab main andaza nahi lagata ke kya parhna hai. Weekly plan khud update hota hai meri scores se aur main ab sach mein follow karta hoon." },
  { name: "Fatima Noor", role: "NED ki tayyari karne wali, Karachi", rating: 4, body: "Students ke share kiye hue past papers aur notes sone pe suhaga hain. Apne subject ke 5 saal ke solved papers minutes mein mil gaye." },
  { name: "Bilal Ahmed", role: "UET ki tayyari karne wala, Lahore", rating: 5, body: "Har study block se pehle Quiz Rush mind fresh rakhta hai. Physics ki accuracy 54% se 81% ho gayi sirf 6 hafton mein." },
  { name: "Zainab Malik", role: "SAT candidate, Lahore", rating: 5, body: "Doubt solver sirf jawab nahi deta, poora steps bhi samjhata hai. Jaise raat ke 2 baje bhi tutor saath ho." },
  { name: "Usman Tariq", role: "GIKI ki tayyari karne wala, Peshawar", rating: 4, body: "Calendar aur tasks ek jagah par hain to kabhi deadline miss nahi hoti. Simple hai lekin meri prep bilkul organize ho gayi hai." },
];

function HeaderAuthActions() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSignedIn(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  if (signedIn === null) return <div className="h-9 w-40" aria-hidden />;

  if (signedIn) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild><Link to="/dashboard">Go to dashboard</Link></Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
      <Button asChild><Link to="/auth" search={{ mode: "signup" }}>Get started</Link></Button>
    </div>
  );
}

function LandingPage() {

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/60 backdrop-blur-sm bg-background/80 sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="logo-badge grid size-10 shrink-0 place-items-center p-1"><img src={markAsset.url} alt="Parho Likho logo" className="size-full object-contain" /></span>

            <span className="font-display text-lg font-semibold tracking-tight">Parho Likho</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <Link to="/exams" className="hover:text-foreground">Exams</Link>
            <a href="#reviews" className="hover:text-foreground">Reviews</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
          </nav>

          <HeaderAuthActions />

        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 opacity-40" style={{ background: "var(--gradient-hero)" }} />
        <div className="absolute inset-0 -z-10 bg-background/70" />
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-accent" /> AI-powered exam preparation
            </span>
            <h1 className="mt-6 font-display text-5xl md:text-6xl font-semibold leading-[1.05] tracking-tight text-foreground">
              Prepare smarter.<br />
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Score higher.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
              Built for NED, NUST, GIKI, UET, MDCAT, SAT, FAST, PIEAS, IBA, LUMS, COMSATS and other top Pakistani university entry tests. Share study materials, take AI-generated mock tests with instant analysis, get personalized study plans, and keep every deadline on track.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {EXAM_DETAILS.map((e) => (
                <Link
                  key={e.slug}
                  to="/exams/$examSlug"
                  params={{ examSlug: e.slug }}
                  className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {e.exam}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Start free</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/auth">I already have an account</Link></Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">Everything you need in one place</h2>
          <p className="mt-3 text-muted-foreground">Materials, lectures, and AI tools that adapt to how you study.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <Card key={f.title} className="group p-6 transition-all hover:shadow-[var(--shadow-soft)] hover:-translate-y-0.5">
              <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 max-w-2xl">
            <h2 className="font-display text-3xl md:text-4xl font-semibold">Loved by students preparing right now</h2>
            <p className="mt-3 text-muted-foreground">Real feedback from aspirants using Parho Likho for entry-test prep.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <Card key={r.name} className="flex h-full flex-col p-6">
                <div className="flex items-center gap-0.5 text-accent" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`size-4 ${i < r.rating ? "fill-current" : "opacity-25"}`} />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">"{r.body}"</p>
                <div className="mt-5 flex items-center gap-3 border-t border-border/60 pt-4">
                  <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {r.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{r.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{r.role}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="pricing" className="mx-auto max-w-4xl px-6 py-24 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-semibold">Ready to level up your prep?</h2>
        <p className="mt-3 text-muted-foreground">Free to start. No card required.</p>
        <div className="mt-8"><Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Create your account</Link></Button></div>
      </section>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        <div className="logo-badge mx-auto mb-4 w-fit rounded-2xl p-3"><img src={logoAsset.url} alt="Parho Likho" className="h-24 w-auto object-contain" /></div>
        © {new Date().getFullYear()} Parho Likho
      </footer>
    </div>
  );
}
