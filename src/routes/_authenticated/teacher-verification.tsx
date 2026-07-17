import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldCheck, ShieldAlert, Upload, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher, useProfile } from "@/hooks/use-auth";
import { verifyTeacherCv } from "@/lib/teacher-cv.functions";

export const Route = createFileRoute("/_authenticated/teacher-verification")({
  head: () => ({ meta: [{ title: "Teacher verification — Parho Likho" }] }),
  component: TeacherVerificationPage,
});

function TeacherVerificationPage() {
  const { data: user } = useCurrentUser();
  const { data: profile } = useProfile();
  const isTeacher = useIsTeacher();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const verify = useServerFn(verifyTeacherCv);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const status = (profile as any)?.cv_status as string | undefined;
  const note = (profile as any)?.cv_note as string | undefined;

  if (profile && !isTeacher) {
    // Students shouldn't be here.
    navigate({ to: "/dashboard", replace: true });
    return null;
  }

  const submit = async () => {
    if (!user || !file) return;
    const ok = ["application/pdf", "image/", "text/"].some((t) => file.type.startsWith(t));
    if (!ok) return toast.error("Upload a PDF or image of your CV");
    if (file.size > 8 * 1024 * 1024) return toast.error("File must be under 8 MB");
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() || "pdf";
      const path = `${user.id}/cv-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("teacher-cvs").upload(path, file, { upsert: true });
      if (up.error) throw up.error;
      const res = await verify({ data: { cvPath: path } });
      qc.invalidateQueries({ queryKey: ["profile"] });
      if (res.status === "verified") {
        toast.success("CV verified — welcome aboard!");
        navigate({ to: "/dashboard", replace: true });
      } else {
        toast.error("CV rejected: " + res.note);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold">Teacher verification</h1>
          <p className="text-sm text-muted-foreground">Upload your CV so we can confirm you're qualified to teach.</p>
        </div>
      </div>

      <Card className="mt-6 p-6 space-y-5">
        {status === "verified" ? (
          <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <ShieldCheck className="mt-0.5 size-5 text-primary" />
            <div>
              <p className="font-medium">You're verified</p>
              <p className="text-sm text-muted-foreground">{note}</p>
            </div>
          </div>
        ) : (
          <>
            {status === "rejected" && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                <ShieldAlert className="mt-0.5 size-5 text-destructive" />
                <div>
                  <p className="font-medium">Previous submission rejected</p>
                  <p className="text-sm text-muted-foreground">{note}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Please upload a stronger, complete CV.</p>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground flex items-center gap-2"><FileText className="size-4" /> What we check</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Full name and contact details</li>
                <li>Academic qualifications (at least bachelor's) or documented teaching experience</li>
                <li>Relevant subject expertise for competitive exams</li>
                <li><span className="text-foreground font-medium">CNIC number</span> (13 digits, e.g. 12345-1234567-1) clearly printed on the CV</li>
                <li><span className="text-foreground font-medium">Date of birth</span> — you must be 18 or older</li>
              </ul>
              <p className="mt-2 text-xs">PDF or image, up to 8 MB. Each CNIC can only be used once. Verification is AI-driven and strict.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cv">Your CV</Label>
              <Input id="cv" type="file" accept=".pdf,image/*,.txt"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              {file && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary">{file.name}</Badge>
                  <span>{(file.size / 1024).toFixed(0)} KB</span>
                </div>
              )}
            </div>

            <Button onClick={submit} disabled={!file || busy} className="w-full">
              {busy ? <><Loader2 className="mr-2 size-4 animate-spin" /> Verifying…</> : <><Upload className="mr-2 size-4" /> Submit for verification</>}
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
