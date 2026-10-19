import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useCurrentUser } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { EXAMS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings \u2014 Parho Likho" }, { name: "description", content: "Update your Parho Likho account preferences." }, { property: "og:title", content: "Settings \u2014 Parho Likho" }, { property: "og:description", content: "Update your Parho Likho account preferences." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile } = useProfile();
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [examTarget, setExamTarget] = useState(profile?.exam_target ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: fullName, bio, exam_target: examTarget,
    }).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    qc.invalidateQueries({ queryKey: ["profile"] });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>
      <p className="mt-1 text-muted-foreground">Update your profile.</p>
      <Card className="mt-6 p-6">
        <form onSubmit={save} className="space-y-4">
          <div><Label htmlFor="email">Email</Label><Input id="email" value={user?.email ?? ""} disabled /></div>
          <div><Label htmlFor="name">Full name</Label><Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
          <div><Label htmlFor="target">Exam target</Label>
            <Select value={examTarget} onValueChange={setExamTarget}>
              <SelectTrigger id="target"><SelectValue placeholder="Choose an exam" /></SelectTrigger>
              <SelectContent>
                {EXAMS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label htmlFor="bio">Bio</Label><Textarea id="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        </form>
      </Card>
    </div>
  );
}
