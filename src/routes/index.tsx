import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Brain, Calendar as CalendarIcon, GraduationCap, MessageSquareHeart, Sparkles, Users, LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parho Likho — AI-powered exam prep for students & teachers" },
      { name: "description", content: "Share study materials, take AI-generated mock tests with personalized analysis and study plans, join live lectures, and connect with mentors." },
    ],
  }),
  component: LandingPage,
});

const features = [
  { icon: Brain, title: "AI Mock Tests", body: "Generate tests tuned to your subject, topic, and level. Instant grading with per-topic mastery scoring." },
  { icon: LineChart, title: "AI Analysis", body: "Every attempt is broken down into strengths, weaknesses, and a clear improvement roadmap." },
  { icon: Sparkles, title: "Personalized Study Plans", body: "A weekly plan built from your recent performance and target exam — updated as you learn." },
  { icon: BookOpen, title: "Study Material Exchange", body: "Upload and access past papers, notes, and revision guides from peers and mentors." },
  { icon: GraduationCap, title: "Courses & Lectures", body: "Structured teacher-created courses plus live and recorded lectures with recordings." },
  { icon: MessageSquareHeart, title: "1:1 Mentorship", body: "Request a mentor, get accepted, and chat directly — realtime guidance when you need it." },
  { icon: CalendarIcon, title: "Calendar & Tasks", body: "Track exams, deadlines, lectures and study sessions in one calendar with a task queue." },
  { icon: Users, title: "For students & teachers", body: "Role-aware dashboards. Teachers upload materials, schedule lectures, and mentor learners." },
];

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/60 backdrop-blur-sm bg-background/80 sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-[var(--shadow-soft)]">
              <GraduationCap className="size-5" />
            </div>
            <span className="font-display text-lg font-semibold">Parho Likho</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#for-teachers" className="hover:text-foreground">For teachers</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
            <Button asChild><Link to="/auth" search={{ mode: "signup" }}>Get started</Link></Button>
          </div>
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
              Built for NED, NUST, GIKI, UET, MDCAT, SAT, FAST and MEHRAN aspirants. Share study materials, take AI-generated mock tests with instant analysis, get personalized study plans, and connect with mentors.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["NED","NUST","GIKI","UET","MDCAT","SAT","FAST","MEHRAN"].map((e) => (
                <span key={e} className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">{e}</span>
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
          <p className="mt-3 text-muted-foreground">Materials, courses, live lectures, mentorship, and AI tools that adapt to how you study.</p>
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

      {/* For teachers */}
      <section id="for-teachers" className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-6 py-20 grid gap-10 md:grid-cols-2 items-center">
          <div>
            <span className="text-sm font-medium text-accent">For teachers</span>
            <h2 className="mt-3 font-display text-3xl md:text-4xl font-semibold">Teach the way you want. Reach more students.</h2>
            <p className="mt-4 text-muted-foreground">Publish structured courses, schedule live sessions, upload recordings, and mentor students 1:1 — all with a clean teacher dashboard.</p>
            <div className="mt-6"><Button asChild size="lg"><Link to="/auth" search={{ mode: "signup", role: "teacher" }}>Join as a teacher</Link></Button></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { k: "Course builder", v: "Modules & lessons" },
              { k: "Live lectures", v: "Meet/Zoom link + recording" },
              { k: "Mentorship", v: "Realtime 1:1 chat" },
              { k: "Analytics", v: "See how students learn" },
            ].map((x) => (
              <Card key={x.k} className="p-5">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{x.k}</div>
                <div className="mt-1 font-display text-lg font-semibold">{x.v}</div>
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

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Parho Likho
      </footer>
    </div>
  );
}
