import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Video, Plus, Trash2, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SUBJECTS } from "@/lib/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { OWNERSHIP_CONFIRMATION_TEXT } from "@/lib/ownership-confirmation";

export const Route = createFileRoute("/_authenticated/teach/lectures")({
  head: () => ({ meta: [{ title: "My Lectures — Parho Likho" }] }),
  component: TeachLecturesPage,
});

type Lecture = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  scheduled_at: string | null;
  is_live: boolean;
  meeting_url: string | null;
  recording_url: string | null;
};

function TeachLecturesPage() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Lecture | null>(null);

  const { data: lectures, isLoading } = useQuery({
    queryKey: ["teach-lectures", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lectures")
        .select("*")
        .eq("teacher_id", user!.id)
        .order("scheduled_at", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data as Lecture[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lectures").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["teach-lectures"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  function openNew() { setEditing(null); setOpen(true); }
  function openEdit(l: Lecture) { setEditing(l); setOpen(true); }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">My Lectures</h1>
          <p className="text-sm text-muted-foreground">Schedule live sessions and share recordings with students.</p>
        </div>
        <Button onClick={openNew}><Plus className="size-4" /> New lecture</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !lectures?.length ? (
        <Card className="p-10 text-center">
          <Video className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No lectures yet. Create your first one.</p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {lectures.map((l) => {
            const scheduled = l.scheduled_at ? new Date(l.scheduled_at) : null;
            return (
              <Card key={l.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium truncate">{l.title}</div>
                    {l.is_live && <Badge className="bg-red-500 hover:bg-red-500 text-white">Live</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {l.subject && <Badge variant="outline">{l.subject}</Badge>}
                    {scheduled && <Badge variant="secondary">{scheduled.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</Badge>}
                    {l.recording_url && <Badge variant="outline">Recording</Badge>}
                  </div>
                  {l.description && <p className="text-xs text-muted-foreground line-clamp-2">{l.description}</p>}
                  <div className="flex items-center gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => openEdit(l)}><Pencil className="size-3.5" /> Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => del.mutate(l.id)}><Trash2 className="size-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><span className="hidden" /></DialogTrigger>
        <LectureForm
          key={editing?.id ?? "new"}
          initial={editing}
          userId={user?.id}
          onDone={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["teach-lectures"] }); }}
        />
      </Dialog>
    </div>
  );
}

const MEETING_HOSTS = [
  "zoom.us", "zoom.com",
  "meet.google.com", "meet.jit.si", "jit.si",
  "teams.microsoft.com", "teams.live.com",
  "webex.com", "gotomeet.me", "gotomeeting.com",
  "whereby.com", "bluejeans.com", "skype.com",
  "discord.gg", "discord.com",
];

const RECORDING_HOSTS = [
  "youtube.com", "youtu.be", "m.youtube.com",
  "drive.google.com", "docs.google.com",
  "vimeo.com", "player.vimeo.com",
  "dropbox.com", "onedrive.live.com", "1drv.ms",
  "loom.com", "wistia.com", "streamable.com",
  "facebook.com", "fb.watch",
];

function hostMatches(host: string, allowed: string[]) {
  const h = host.toLowerCase().replace(/^www\./, "");
  return allowed.some((d) => h === d || h.endsWith("." + d));
}

function validateMeetingUrl(url: string): string | null {
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return "Meeting URL is not a valid link"; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "Meeting URL must start with https://";
  if (!hostMatches(u.hostname, MEETING_HOSTS)) {
    return "Meeting URL must be from Zoom, Google Meet, Teams, Webex, Whereby, Jitsi, etc.";
  }
  return null;
}

function validateRecordingUrl(url: string): string | null {
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return "Recording URL is not a valid link"; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "Recording URL must start with https://";
  if (!hostMatches(u.hostname, RECORDING_HOSTS)) {
    return "Recording URL must be from YouTube, Vimeo, Google Drive, Loom, Dropbox, etc.";
  }
  return null;
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function LectureForm({ initial, userId, onDone }: { initial: Lecture | null; userId: string | undefined; onDone: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [scheduled, setScheduled] = useState(toLocalInput(initial?.scheduled_at ?? null));
  const [meetingUrl, setMeetingUrl] = useState(initial?.meeting_url ?? "");
  const [recordingUrl, setRecordingUrl] = useState(initial?.recording_url ?? "");
  const [isLive, setIsLive] = useState(initial?.is_live ?? false);
  const [busy, setBusy] = useState(false);
  const [ownershipOk, setOwnershipOk] = useState(false);

  async function logAudit(outcome: "accepted" | "rejected", reason: string | null, lectureId?: string | null) {
    if (!userId) return;
    try {
      await supabase.from("lecture_audit_log").insert({
        teacher_id: userId,
        action: initial ? "update" : "create",
        outcome,
        reason,
        title: title.trim() || null,
        subject: subject || null,
        meeting_url: meetingUrl.trim() || null,
        recording_url: recordingUrl.trim() || null,
        is_live: isLive,
        scheduled_at: scheduled ? new Date(scheduled).toISOString() : null,
        lecture_id: lectureId ?? initial?.id ?? null,
      });
    } catch {
      // best-effort audit; never block the user
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (!title.trim()) {
      await logAudit("rejected", "Title is required");
      return toast.error("Title is required");
    }
    if (!meetingUrl.trim() && !recordingUrl.trim()) {
      await logAudit("rejected", "No meeting or recording link provided");
      return toast.error("Add a meeting link or a recording link to create the lecture");
    }
    const meetErr = validateMeetingUrl(meetingUrl.trim());
    if (meetErr) {
      await logAudit("rejected", `Meeting URL: ${meetErr}`);
      return toast.error(meetErr);
    }
    const recErr = validateRecordingUrl(recordingUrl.trim());
    if (recErr) {
      await logAudit("rejected", `Recording URL: ${recErr}`);
      return toast.error(recErr);
    }
    if (!initial && !ownershipOk) {
      await logAudit("rejected", "Ownership confirmation not ticked");
      return toast.error("Please confirm you own or have permission to share this content");
    }
    setBusy(true);
    try {
      const basePayload = {
        teacher_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        subject: subject || null,
        scheduled_at: scheduled ? new Date(scheduled).toISOString() : null,
        meeting_url: meetingUrl.trim() || null,
        recording_url: recordingUrl.trim() || null,
        is_live: isLive,
      };
      const payload = initial
        ? basePayload
        : {
            ...basePayload,
            ownership_confirmed: true,
            ownership_confirmed_at: new Date().toISOString(),
            ownership_confirmation_text: OWNERSHIP_CONFIRMATION_TEXT,
          };
      const q = initial
        ? supabase.from("lectures").update(payload).eq("id", initial.id).select("id").single()
        : supabase.from("lectures").insert(payload).select("id").single();
      const { data, error } = await q;
      if (error) throw error;
      await logAudit("accepted", null, data?.id ?? null);
      toast.success(initial ? "Updated" : "Created");
      onDone();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Save failed";
      await logAudit("rejected", `DB error: ${msg}`);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }


  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{initial ? "Edit lecture" : "New lecture"}</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">

        <div className="space-y-1.5">
          <Label htmlFor="l-title">Title</Label>
          <Input id="l-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="l-desc">Description</Label>
          <Textarea id="l-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="l-time">Scheduled at</Label>
            <Input id="l-time" type="datetime-local" value={scheduled} onChange={(e) => setScheduled(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Provide at least one link: a meeting URL (for live) or a recording URL.</p>
        <div className="space-y-1.5">
          <Label htmlFor="l-meet">Meeting URL (Zoom / Meet / etc.)</Label>
          <Input id="l-meet" type="url" placeholder="https://…" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="l-rec">Recording URL</Label>
          <Input id="l-rec" type="url" placeholder="https://… (YouTube, Drive, etc.)" value={recordingUrl} onChange={(e) => setRecordingUrl(e.target.value)} />
        </div>
        <div className="flex items-center justify-between rounded-md border p-3">
          <div>
            <div className="text-sm font-medium">Mark as live now</div>
            <div className="text-xs text-muted-foreground">Highlights this lecture as currently streaming.</div>
          </div>
          <Switch checked={isLive} onCheckedChange={setIsLive} />
        </div>
        {!initial && (
          <label htmlFor="l-own" className="flex items-start gap-2 rounded-md border p-3 text-xs cursor-pointer bg-muted/30">
            <Checkbox id="l-own" className="mt-0.5 shrink-0" checked={ownershipOk} onCheckedChange={(v) => setOwnershipOk(v === true)} />
            <span className="leading-relaxed">{OWNERSHIP_CONFIRMATION_TEXT}</span>
          </label>
        )}
        <DialogFooter>
          <Button type="submit" disabled={busy || (!initial && !ownershipOk)}>{busy ? "Saving…" : initial ? "Save changes" : "Create lecture"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
