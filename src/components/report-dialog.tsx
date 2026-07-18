import { useEffect, useRef, useState } from "react";
import { Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

const REASONS = [
  "Harassment or bullying",
  "Inappropriate content",
  "Spam or scam",
  "Impersonation",
  "Hate speech",
  "Academic dishonesty",
  "Other rule violation",
] as const;

const MAX_FILES = 4;
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB per file

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  reporterId: string | undefined;
  reportedId?: string | null;
  reportedName?: string | null;
  mentorshipId?: string | null;
  category?: string; // e.g. "chat", "general"
};

export function ReportDialog({
  open, onOpenChange, reporterId, reportedId, reportedName, mentorshipId, category,
}: Props) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setReason(""); setDetails(""); setFiles([]); setSubmitting(false);
    }
  }, [open]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    const next: File[] = [...files];
    for (const f of incoming) {
      if (next.length >= MAX_FILES) { toast.error(`Up to ${MAX_FILES} files.`); break; }
      if (f.size > MAX_BYTES) { toast.error(`${f.name} exceeds 8 MB.`); continue; }
      next.push(f);
    }
    setFiles(next);
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async () => {
    if (!reporterId) return toast.error("Please sign in.");
    if (!reason) return toast.error("Pick a reason.");
    setSubmitting(true);
    try {
      const evidence_urls: string[] = [];
      for (const f of files) {
        const safe = f.name.replace(/[^\w.\-]+/g, "_").slice(0, 80);
        const path = `${reporterId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
        const { error: upErr } = await supabase.storage.from("report-evidence").upload(path, f, {
          cacheControl: "3600", upsert: false, contentType: f.type || undefined,
        });
        if (upErr) throw upErr;
        evidence_urls.push(path);
      }
      const { error } = await supabase.from("user_reports").insert({
        reporter_id: reporterId,
        reported_id: reportedId ?? null,
        mentorship_id: mentorshipId ?? null,
        reason,
        details: details.trim() || null,
        category: category ?? (reportedId ? "user" : "general"),
        evidence_urls,
      });
      if (error) throw error;
      toast.success("Report submitted. Our team will review it.");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const title = reportedName ? `Report ${reportedName}` : "Report an issue";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Reports are confidential. Add evidence (screenshots or documents) so our team can act quickly.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Reason</Label>
            <div className="grid gap-1.5">
              {REASONS.map((r) => (
                <label key={r} className="flex items-center gap-2 rounded-md border p-2 text-sm cursor-pointer hover:bg-accent">
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={reason === r}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  {r}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-details">Details</Label>
            <Textarea
              id="report-details"
              placeholder="Describe what happened, when, and any usernames or context…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              maxLength={2000}
            />
          </div>
          <div className="space-y-2">
            <Label>Evidence (optional)</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={files.length >= MAX_FILES}
              >
                <Paperclip className="mr-1.5 h-4 w-4" />
                Attach files
              </Button>
              <span className="text-xs text-muted-foreground">
                Up to {MAX_FILES} files · 8 MB each · images, PDFs, docs
              </span>
              <Input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>
            {files.length > 0 && (
              <ul className="mt-1 grid gap-1.5">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-2 py-1.5 text-xs">
                    <span className="truncate">{f.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-muted-foreground">{(f.size / 1024).toFixed(0)} KB</span>
                      <button
                        type="button"
                        aria-label="Remove"
                        className="rounded p-0.5 hover:bg-accent"
                        onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!reason || submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
