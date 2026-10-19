import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { FileText, Download, Trash2, Upload, Search, X, ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";
import { verifyMaterial } from "@/lib/materials.functions";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SUBJECTS } from "@/lib/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { OWNERSHIP_CONFIRMATION_TEXT } from "@/lib/ownership-confirmation";


export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({ meta: [{ title: "Study Materials \u2014 Parho Likho" }, { name: "description", content: "Browse and share exam notes and past papers." }, { property: "og:title", content: "Study Materials \u2014 Parho Likho" }, { property: "og:description", content: "Browse and share exam notes and past papers." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: MaterialsPage,
});

const ANY = "__any__";
const TYPES = [
  { value: "past_paper", label: "Past Paper" },
  { value: "notes", label: "Notes" },
  { value: "guide", label: "Guide" },
] as const;
const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES.map((t) => [t.value, t.label]));

function MaterialsPage() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();

  const [q, setQ] = useState("");
  const [subject, setSubject] = useState<string>(ANY);
  const [type, setType] = useState<string>(ANY);
  const [open, setOpen] = useState(false);

  const { data: materials, isLoading } = useQuery({
    queryKey: ["materials", subject, type],
    queryFn: async () => {
      let query = supabase.from("materials_shared").select("*");
      if (subject !== ANY) query = query.eq("subject", subject);
      if (type !== ANY) query = query.eq("type", type);
      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((m) => ({
        ...m,
        id: m.id as string,
        title: m.title ?? "",
        type: m.type ?? "notes",
        uploader_id: m.uploader_id as string,
        verification_status: m.verification_status ?? "unverified",
      }));
    },
  });

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return materials ?? [];
    return (materials ?? []).filter((m) =>
      m.title.toLowerCase().includes(n) || (m.description ?? "").toLowerCase().includes(n),
    );
  }, [materials, q]);

  const del = useMutation({
    mutationFn: async (m: { id: string; file_path: string | null }) => {
      if (m.file_path) await supabase.storage.from("materials").remove([m.file_path]);
      const { error } = await supabase.from("materials").delete().eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["materials"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  async function download(m: { file_path: string | null; file_url: string | null; title: string }) {
    try {
      let url: string | null = null;
      if (m.file_path) {
        const { data, error } = await supabase.storage
          .from("materials")
          .createSignedUrl(m.file_path, 60, { download: m.title || true });
        if (error) throw error;
        url = data.signedUrl;
      } else if (m.file_url) {
        url = m.file_url;
      }
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.rel = "noopener";
      a.download = m.title || "";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e: any) {
      toast.error(e?.message ?? "Download failed");
    }
  }

  const hasFilters = q || subject !== ANY || type !== ANY;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Study Materials</h1>
          <p className="text-sm text-muted-foreground">Share and download past papers, notes, and guides.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Upload className="size-4" /> Upload</Button>
          </DialogTrigger>
          <UploadDialog onDone={() => { setOpen(false); qc.invalidateQueries({ queryKey: ["materials"] }); }} userId={user?.id} />
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search materials…" className="pl-9" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All subjects</SelectItem>
                {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All types</SelectItem>
                {TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {hasFilters && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{filtered.length} {filtered.length === 1 ? "result" : "results"}</span>
              <Button variant="ghost" size="sm" onClick={() => { setQ(""); setSubject(ANY); setType(ANY); }}>
                <X className="size-3.5" /> Clear
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 flex gap-3">
                <Skeleton className="size-10 rounded-md shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-8 w-28 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !filtered.length ? (
        <Card className="p-10 text-center animate-fade-in">
          <FileText className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            {hasFilters ? "No materials match your filters." : "No materials yet. Be the first to upload!"}
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((m) => (
            <Card key={m.id} className="animate-fade-in transition duration-200 hover:-translate-y-0.5 hover:shadow-elegant">
              <CardContent className="p-4 flex gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <FileText className="size-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-medium truncate">{m.title}</div>
                    <VerificationBadge status={m.verification_status} note={m.verification_note} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {m.subject && <Badge variant="outline">{m.subject}</Badge>}
                    <Badge variant="secondary">{TYPE_LABEL[m.type] ?? m.type}</Badge>
                  </div>
                  {m.description && <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{m.description}</p>}
                  <div className="mt-3 flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => download(m)} disabled={!m.file_path && !m.file_url}>
                      <Download className="size-3.5" /> Download
                    </Button>
                    {user?.id === m.uploader_id && (
                      <Button size="sm" variant="ghost" onClick={() => del.mutate({ id: m.id, file_path: m.file_path })}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
}

function UploadDialog({ userId, onDone }: { userId: string | undefined; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState<string>("");
  const [type, setType] = useState<string>("notes");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "verifying">("idle");
  const [ownershipOk, setOwnershipOk] = useState(false);
  const verify = useServerFn(verifyMaterial);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    const file = fileRef.current?.files?.[0];
    if (!title.trim()) return toast.error("Title is required");
    if (!file) return toast.error("Please choose a file");
    if (file.size > 25 * 1024 * 1024) return toast.error("File must be under 25 MB");
    if (!ownershipOk) return toast.error("Please confirm you own or have permission to share this content");
    setBusy(true);
    setStatus("uploading");
    try {
      // Hash file contents for duplicate detection
      const buf = await file.arrayBuffer();
      const hashBuf = await crypto.subtle.digest("SHA-256", buf);
      const fileHash = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const dup = await supabase.rpc("find_material_by_hash", { _hash: fileHash });
      if (dup.error) throw dup.error;
      const existing = dup.data?.[0];
      if (existing) {
        toast.error("This file has already been uploaded", {
          description: existing.is_mine
            ? `You already uploaded this as "${existing.title}".`
            : `Someone already shared this exact file as "${existing.title}".`,
        });
        return;
      }

      const ext = file.name.split(".").pop() ?? "bin";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("materials").upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const ins = await supabase.from("materials").insert({
        uploader_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        subject: subject || null,
        type,
        file_path: path,
        file_hash: fileHash,
        ownership_confirmed: true,
        ownership_confirmed_at: new Date().toISOString(),
        ownership_confirmation_text: OWNERSHIP_CONFIRMATION_TEXT,
      }).select("id").single();
      if (ins.error) {
        await supabase.storage.from("materials").remove([path]);
        if (ins.error.code === "23505") {
          toast.error("This file has already been uploaded");
          return;
        }
        throw ins.error;
      }

      setStatus("verifying");
      let res: { status: string; note?: string } | null = null;
      try {
        res = await verify({ data: { materialId: ins.data.id } });
      } catch (verr) {
        // Verification failed to run — reject the upload to be safe.
        await supabase.from("materials").delete().eq("id", ins.data.id);
        await supabase.storage.from("materials").remove([path]);
        toast.error("Upload blocked", {
          description: `Content check unavailable: ${verr instanceof Error ? verr.message : "failed"}. Please try again.`,
        });
        return;
      }

      if (res.status !== "verified") {
        // Reject: delete the row and stored file so mismatched material never lands in the library.
        await supabase.from("materials").delete().eq("id", ins.data.id);
        await supabase.storage.from("materials").remove([path]);
        toast.error("Upload rejected — content doesn't match", {
          description: res.note || "The file's contents don't match the declared title, subject, or type.",
          duration: 10000,
        });
        return;
      }

      toast.success("Uploaded and content verified");
      onDone();

    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      setStatus("idle");
    }
  }


  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Upload material</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="m-title">Title</Label>
          <Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="m-desc">Description</Label>
          <Textarea id="m-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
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
            <Label>Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="m-file">File (PDF, image, doc — up to 25 MB)</Label>
          <Input id="m-file" ref={fileRef} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*" required />
        </div>
        <label htmlFor="m-own" className="flex items-start gap-2 rounded-md border p-3 text-xs cursor-pointer bg-muted/30">
          <Checkbox id="m-own" className="mt-0.5 shrink-0" checked={ownershipOk} onCheckedChange={(v) => setOwnershipOk(v === true)} />
          <span className="leading-relaxed">{OWNERSHIP_CONFIRMATION_TEXT}</span>
        </label>
        <DialogFooter>
          <Button type="submit" disabled={busy || !ownershipOk}>
            {status === "uploading" ? "Uploading…" : status === "verifying" ? "Verifying content…" : "Upload"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function VerificationBadge({ status, note }: { status?: string | null; note?: string | null }) {
  if (!status || status === "unverified") return null;
  if (status === "verifying") {
    return <Badge variant="outline" className="gap-1"><Loader2 className="size-3 animate-spin" /> Checking</Badge>;
  }
  if (status === "verified") {
    return (
      <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-600 dark:text-emerald-400" title={note ?? undefined}>
        <ShieldCheck className="size-3" /> Verified
      </Badge>
    );
  }
  if (status === "mismatch") {
    return (
      <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400" title={note ?? undefined}>
        <ShieldAlert className="size-3" /> May not match
      </Badge>
    );
  }
  return null;
}
