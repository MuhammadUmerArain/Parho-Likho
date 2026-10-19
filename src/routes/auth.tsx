import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import markAsset from "@/assets/parho-likho-mark.png.asset.json";
import logoAsset from "@/assets/parho-likho-logo-2.png.asset.json";

import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";

const search = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "Sign in \u2014 Parho Likho" }, { name: "description", content: "Sign in to Parho Likho to access AI-powered exam prep." }, { property: "og:title", content: "Sign in \u2014 Parho Likho" }, { property: "og:description", content: "Sign in to Parho Likho to access AI-powered exam prep." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">(mode ?? "signin");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsDetails, setShowTermsDetails] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
      else setChecking(false);
    });
  }, [navigate]);

  const [pendingAction, setPendingAction] = useState<"signup" | "google" | null>(null);

  const doGoogle = async () => {
    setLoading(true);
    // Return to the public /auth route: its session check bounces to /dashboard
    // once the session is hydrated. Returning to "/" left users on the landing
    // page still showing "Sign in", which looked like a failed login.
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
    if (res.error) { toast.error(res.error.message || "Google sign-in failed"); setLoading(false); return; }
    if (res.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  };

  const handleForgotPassword = async () => {
    if (!email) { toast.error("Enter your email above first"); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password reset link sent — check your inbox.");
  };


  const handleGoogle = async () => {
    setTermsAccepted(false);
    setShowTermsDetails(false);
    setPendingAction("google");
    setTermsOpen(true);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back!");
    navigate({ to: "/dashboard", replace: true });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setTermsAccepted(false);
    setShowTermsDetails(false);
    setPendingAction("signup");
    setTermsOpen(true);
  };

  const finalizeSignUp = async () => {
    setTermsOpen(false);
    if (pendingAction === "google") {
      setPendingAction(null);
      try { localStorage.setItem("terms_accepted_at", new Date().toISOString()); } catch {}
      await doGoogle();
      return;
    }
    setPendingAction(null);
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { full_name: fullName, role: "student", terms_accepted_at: new Date().toISOString() },
      },
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    // No session = email confirmation pending, or the address is already
    // registered (Supabase returns an obfuscated user). Navigating to the
    // dashboard here would bounce straight back to /auth with no explanation.
    if (!data.session) {
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        toast.error("That email is already registered — sign in instead.");
        setTab("signin");
        return;
      }
      toast.success("Check your email to confirm your account, then sign in.");
      setTab("signin");
      return;
    }
    toast.success("Account created — you're in!");
    navigate({ to: "/dashboard", replace: true });
  };


  if (checking) return null;

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">
      {/* Left brand panel */}
      <div className="hidden md:flex flex-col justify-between p-10 text-primary-foreground relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <Link to="/" className="flex items-center gap-3 relative z-10">
          <div className="grid size-11 place-items-center logo-badge">
            <img src={markAsset.url} alt="" className="size-8 object-contain" />
          </div>
          <span className="font-display text-xl font-semibold">Parho Likho</span>
        </Link>

        <div className="relative z-10">
          <h2 className="font-display text-4xl font-semibold leading-tight">Every study session, sharper than the last.</h2>
          <p className="mt-4 text-white/80 max-w-md">AI-generated mock tests, personalized plans, and instant doubt solving — the complete prep loop.</p>
        </div>
        <div className="text-xs text-white/60 relative z-10">© {new Date().getFullYear()} Parho Likho</div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 md:p-10">
        <Card className="w-full max-w-md p-6 md:p-8">
          <div className="md:hidden mb-6 flex justify-center">
            <div className="logo-badge rounded-2xl p-3"><img src={logoAsset.url} alt="Parho Likho" className="h-20 w-auto object-contain" /></div>
          </div>

          <h1 className="font-display text-2xl font-semibold">{tab === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{tab === "signin" ? "Sign in to continue your prep." : "Start prepping in under a minute."}</p>

          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")} className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-6">
              <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={handleGoogle}>
                <GoogleIcon /> Continue with Google
              </Button>
              <Divider />
              <form onSubmit={handleSignIn} className="space-y-4">
                <div><Label htmlFor="si-email">Email</Label><Input id="si-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="si-password">Password</Label>
                    <button type="button" onClick={handleForgotPassword} disabled={loading} className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                      Forgot password?
                    </button>
                  </div>
                  <Input id="si-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>

              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-6">
              <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={handleGoogle}>
                <GoogleIcon /> Continue with Google
              </Button>
              <Divider />
              <form onSubmit={handleSignUp} className="space-y-4">
                <div><Label htmlFor="su-name">Full name</Label><Input id="su-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
                <div><Label htmlFor="su-email">Email</Label><Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                <div><Label htmlFor="su-password">Password</Label><Input id="su-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button>
              </form>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent className="max-w-lg p-0 gap-0 max-h-[92vh] flex flex-col">
          <DialogHeader className="p-5 pb-3 border-b">
            <DialogTitle className="text-base">Terms & Privacy</DialogTitle>
            <DialogDescription className="text-xs">
              Accept our Terms of Service and Privacy Policy to {pendingAction === "google" ? "continue with Google" : "create your account"}.
            </DialogDescription>
          </DialogHeader>
          {!showTermsDetails && (
            <div className="p-5 space-y-3 text-sm">
              <p className="text-muted-foreground">
                By continuing you agree to our Terms of Service and Privacy Policy, including the disclaimers, liability limits, indemnification, class-action waiver, and Pakistan governing-law and arbitration clauses.
              </p>
              <button
                type="button"
                onClick={() => setShowTermsDetails(true)}
                className="text-primary underline underline-offset-4 hover:opacity-80 text-sm font-medium"
              >
                Read full Terms & Privacy Policy
              </button>
            </div>
          )}
          {showTermsDetails && (
          <>
          <div className="px-5 pt-3 pb-2 flex items-center justify-between border-b">
            <span className="text-xs font-medium text-muted-foreground">Full Terms & Privacy Policy</span>
            <button
              type="button"
              onClick={() => setShowTermsDetails(false)}
              className="text-primary underline underline-offset-4 hover:opacity-80 text-xs font-medium"
            >
              Hide details
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain h-[55vh] px-5 py-4 text-sm leading-relaxed">

            <div className="space-y-3 pr-2">
              <p className="text-xs text-muted-foreground">Last updated: 18 July 2026 · Governing law: Islamic Republic of Pakistan</p>

              <p><strong>1. Acceptance & eligibility.</strong> By creating or using a Parho Likho account ("Service") you enter into a binding agreement with Parho Likho ("we", "us"). You confirm you are at least 13 years old, that all information you provide is accurate, that you have authority to accept these terms, and that you will maintain only one account. If you do not agree, do not use the Service.</p>

              <p><strong>2. Nature of the Service.</strong> Parho Likho is an online platform that connects students and independent teachers/mentors and provides AI-assisted study tools. We are <strong>not</strong> a school, university, tutoring agency, examination body, certification authority, or employer. Teachers and mentors are independent users, not our employees, partners, or agents. We do not guarantee any academic, admission, exam, career, or financial outcome.</p>

              <p><strong>3. User content & license.</strong> You retain ownership of content you upload. You grant Parho Likho a worldwide, non-exclusive, royalty-free, sublicensable, transferable license to host, store, reproduce, adapt, display, distribute, and create derivative works of your content solely to operate, improve, moderate, and promote the Service. You represent and warrant that you are the sole author of, or have obtained all necessary licenses, consents, and permissions for, everything you upload, and that your uploads do not infringe any copyright, trademark, trade secret, privacy, publicity, or other right of any third party.</p>

              <p><strong>3A. User-uploaded content — intermediary safe harbour.</strong> Parho Likho operates as a neutral online intermediary and hosting provider within the meaning of Section 38 of the Prevention of Electronic Crimes Act, 2016 (PECA) and Rule 4 of the Removal and Blocking of Unlawful Online Content Rules, 2021 of Pakistan, and analogous "safe harbour" / "notice-and-takedown" regimes worldwide (including 17 U.S.C. § 512 (DMCA) and Articles 12–15 of the EU e-Commerce Directive 2000/31/EC as replaced by the Digital Services Act). We do <strong>not</strong> pre-screen, endorse, verify the copyright status of, or exercise editorial control over user submissions. We have no actual knowledge of, and no general obligation to monitor for, infringing material. Any copyrighted, pirated, plagiarised, leaked, or otherwise unlawful content that appears on the Service is uploaded solely by the user who submitted it, and that user is <strong>solely and exclusively liable</strong> for any resulting civil, criminal, statutory, or regulatory consequences. You agree not to hold Parho Likho, its owners, directors, employees, or affiliates responsible for any such user-uploaded content.</p>

              <p><strong>4. Prohibited conduct.</strong> You will not: harass, threaten, or bully any user; post hate speech, sexual content involving minors, or profanity in English or Roman Urdu; dox, impersonate, or defame; share exam leaks or engage in academic dishonesty; upload malware or scrape the Service; reverse-engineer or circumvent security; solicit off-platform payments; spam; upload any content that infringes copyright, trademark, or other intellectual-property rights, or that you do not own or have express permission to distribute; or violate any applicable law. Violations may lead to warning, suspension, permanent ban, and referral to authorities.</p>

              <p><strong>5. AI features disclaimer.</strong> Mock tests, analyses, and study plans are generated by artificial intelligence and are provided "AS IS" for educational assistance only. AI output may be inaccurate, incomplete, biased, or outdated. It is <strong>not</strong> professional, academic, medical, legal, or financial advice. You must independently verify anything you rely on. We are not liable for decisions made based on AI output.</p>

              <p><strong>6. Mentorship disclaimer.</strong> We do not vet, endorse, employ, supervise, or guarantee the qualifications or conduct of any mentor or teacher. All interactions occur between users at their own risk. We are not responsible for advice, promises, or conduct of any user, and we make no guarantee of grades, admissions, income, or exam success.</p>

              <p><strong>7. Third-party services.</strong> The Service may link to or embed third-party services (e.g., Zoom, Google Meet, YouTube, Google Drive). We do not control and are not responsible for third-party content, availability, terms, or privacy practices.</p>

              <p><strong>8. Copyright complaints & takedown.</strong> Parho Likho complies with valid takedown notices under Pakistani law, the DMCA (17 U.S.C. § 512), and equivalent regimes. If you believe content infringes your copyright or other rights, email <em>legal@parholikho.app</em> with: (a) your contact details; (b) the copyrighted work; (c) the infringing URL; (d) a good-faith statement the use is unauthorised; (e) a statement under penalty of perjury that the info is accurate and you are the rights-holder or authorised agent; and (f) your signature. We remove infringing material promptly and terminate repeat infringers. Knowingly false notices may expose you to liability. Nothing here obligates us to monitor or pre-screen uploads.</p>

              <p><strong>8A. Uploader indemnity for infringement.</strong> If you upload any content that infringes any third-party right (copyright, trademark, patent, trade secret, moral rights, publicity, privacy), you agree to (i) fully indemnify and hold harmless Parho Likho and its owners, directors, employees, and affiliates from any claim, damages, fines, settlements, and legal fees, (ii) be solely responsible for defending any resulting action, and (iii) reimburse Parho Likho for any cost incurred in removing the content or responding to a takedown notice.</p>

              <p><strong>9. Disclaimers.</strong> THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, ACCURACY, RELIABILITY, UPTIME, SECURITY, OR THAT DATA WILL NOT BE LOST. USE OF THE SERVICE IS AT YOUR SOLE RISK.</p>

              <p><strong>10. Limitation of liability.</strong> TO THE MAXIMUM EXTENT PERMITTED BY LAW, PARHO LIKHO AND ITS OWNERS, DIRECTORS, EMPLOYEES, AGENTS, AND AFFILIATES SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, EXEMPLARY, OR PUNITIVE DAMAGES, OR FOR LOSS OF PROFITS, DATA, GOODWILL, EXAM RESULTS, OR ADMISSION OPPORTUNITIES, ARISING OUT OF OR RELATING TO THE SERVICE. OUR TOTAL AGGREGATE LIABILITY SHALL NOT EXCEED THE GREATER OF (A) FEES YOU PAID US IN THE 12 MONTHS BEFORE THE CLAIM, OR (B) PKR 1,000.</p>

              <p><strong>11. Indemnification.</strong> You agree to defend, indemnify, and hold harmless Parho Likho and its owners, directors, employees, and affiliates from any claim, damage, liability, or expense (including legal fees) arising from your content, use of the Service, conduct toward other users, or breach of these terms or any law.</p>

              <p><strong>12. Assumption of risk.</strong> You accept the inherent risks of online interactions, user-generated content, and AI output, and take sole responsibility for how you act on information from the Service.</p>

              <p><strong>13. Suspension & termination.</strong> We may suspend or terminate any account at our sole discretion, with or without notice, and are not liable for any resulting loss. You may delete your account anytime from the Profile page.</p>

              <p><strong>14. Privacy.</strong> We store profile info, uploaded materials, chat messages, activity, and device metadata to operate, secure, moderate, and improve the Service. We do not sell your personal data. We may share limited data with processors, authorities where legally required, or with your consent. Data may be processed outside Pakistan; you consent to such transfers. Deletion residuals may remain in backups up to 30 days.</p>

              <p><strong>15. Children.</strong> Not directed to children under 13. Parents/guardians of users 13–17 accept these terms on their behalf.</p>

              <p><strong>16. Security.</strong> We use commercially reasonable measures but no online service is perfectly secure. You are responsible for your credentials and all activity under your account.</p>

              <p><strong>17. Modifications.</strong> We may modify these terms at any time. Continued use after changes constitutes acceptance.</p>

              <p><strong>18. Governing law & dispute resolution.</strong> These terms are governed by the laws of the <strong>Islamic Republic of Pakistan</strong>. Disputes shall first be attempted through good-faith negotiation, then by <strong>binding arbitration</strong> before a single arbitrator seated in <strong>Lahore, Pakistan</strong>, conducted in English under the Arbitration Act, 1940. Where arbitration is unavailable, the <strong>courts of Lahore have exclusive jurisdiction</strong>. YOU AND PARHO LIKHO EACH WAIVE ANY RIGHT TO PARTICIPATE IN A CLASS, COLLECTIVE, OR REPRESENTATIVE ACTION, AND ANY RIGHT TO A JURY TRIAL WHERE APPLICABLE.</p>

              <p><strong>19. Force majeure.</strong> No liability for failures caused by events beyond reasonable control (outages, cyberattacks, strikes, government action, natural disasters, war).</p>

              <p><strong>20. General.</strong> If any provision is unenforceable, the rest stays in effect. No waiver by non-enforcement. You may not assign; we may. Entire agreement.</p>

              <p><strong>21. Contact.</strong> Legal & privacy notices: <em>legal@parholikho.app</em>.</p>

              <p className="text-xs text-muted-foreground">Informational only; not legal advice. If any waiver or limitation is held unenforceable, it shall be limited only to the extent necessary and the remainder of these terms shall remain in full force.</p>
            </div>
          </div>
          </>
          )}
          <div className="border-t p-4 space-y-3 bg-background">
            <label htmlFor="terms-accept" className="flex items-start gap-3 text-xs cursor-pointer">
              <Checkbox id="terms-accept" className="mt-0.5 shrink-0" checked={termsAccepted} onCheckedChange={(v) => setTermsAccepted(v === true)} />
              <span className="leading-relaxed">
                I have read and agree to the Terms & Privacy Policy. I confirm I am 13+ and accept the disclaimers, liability limits, indemnification, class-action waiver, and Pakistan governing-law and arbitration clauses.
              </span>
            </label>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button variant="ghost" onClick={() => setTermsOpen(false)} disabled={loading} className="w-full sm:w-auto">Cancel</Button>
              <Button onClick={finalizeSignUp} disabled={!termsAccepted || loading} className="w-full sm:w-auto">
                {loading ? (pendingAction === "google" ? "Continuing…" : "Creating account…") : (pendingAction === "google" ? "Accept & continue" : "Accept & create account")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Divider() {
  return (
    <div className="relative my-6"><div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
      <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or</span></div></div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 size-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.5-1.7 4.4-5.5 4.4-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.7 14.7 2.8 12 2.8 6.9 2.8 2.8 6.9 2.8 12S6.9 21.2 12 21.2c6.9 0 9.2-4.9 9.2-7.4 0-.5-.1-.9-.1-1.3H12z"/>
    </svg>
  );
}
