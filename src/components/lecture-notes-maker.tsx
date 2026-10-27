import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Copy, Download, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MathText } from "@/components/math-text";
import { generateLectureNotes } from "@/lib/lecture-notes.functions";
import { formatLectureNotes, lectureNotesInputSchema, type LectureNotes } from "@/lib/lecture-notes";
import { toast } from "sonner";

export function LectureNotesMaker({
  lectureTitle = "",
  videoId,
}: {
  lectureTitle?: string;
  videoId?: string;
}) {
  const automatic = Boolean(videoId);
  const generate = useServerFn(generateLectureNotes);
  const [title, setTitle] = useState(lectureTitle);
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState<"English" | "Roman Urdu">("English");
  const [notes, setNotes] = useState<LectureNotes | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    const parsed = lectureNotesInputSchema.safeParse({
      title,
      transcript,
      language,
      ...(videoId ? { videoId } : {}),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Add the lecture transcript first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setNotes(await generate({ data: parsed.data }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Notes could not be generated.");
    } finally {
      setLoading(false);
    }
  }

  function downloadNotes() {
    if (!notes) return;
    const url = URL.createObjectURL(new Blob([formatLectureNotes(notes)], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${notes.title.replace(/[^a-zA-Z0-9 -]/g, "").slice(0, 80) || "lecture-notes"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return <section className="space-y-5 border-t pt-6">
    <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><BookOpen className="size-5 text-primary" /> Lecture notes maker</h2>
    <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
      <div className="space-y-2"><Label htmlFor="notes-title">Lecture title</Label><Input id="notes-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} disabled={loading} /></div>
      <div className="space-y-2"><Label htmlFor="notes-language">Notes language</Label><Select value={language} onValueChange={(value) => { if (value === "English" || value === "Roman Urdu") setLanguage(value); }} disabled={loading}><SelectTrigger id="notes-language"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="English">English</SelectItem><SelectItem value="Roman Urdu">Roman Urdu</SelectItem></SelectContent></Select></div>
    </div>
    {automatic ? (
      <div className="space-y-2">
        <Label htmlFor="notes-transcript">Transcript (optional)</Label>
        <Textarea id="notes-transcript" value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="Nothing to paste — notes are made automatically from this video's captions. Add text here only if the video has no captions." className="min-h-24 leading-7" maxLength={60000} disabled={loading} />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Wand2 className="size-3.5" /> Automatic mode: notes are generated from the video's real captions.</p>
      </div>
    ) : (
      <div className="space-y-2"><Label htmlFor="notes-transcript">Lecture transcript</Label><Textarea id="notes-transcript" value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="Paste the lecture transcript or captions…" className="min-h-44 leading-7" maxLength={60000} disabled={loading} /><p className="text-xs text-muted-foreground">Source: pasted transcript · {transcript.length.toLocaleString()} / 60,000 characters</p></div>
    )}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button onClick={handleGenerate} disabled={loading || (!automatic && !transcript.trim())}>{loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}{loading ? "Making notes…" : notes ? "Regenerate notes" : automatic ? "Make notes from this lecture" : "Make notes"}</Button>
    {notes && <article aria-label="Generated lecture notes" className="mx-auto max-w-3xl space-y-6 border-t pt-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-display text-2xl font-semibold">{notes.title}</h3><div className="flex gap-2"><Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(formatLectureNotes(notes)); toast.success("Notes copied"); } catch { toast.error("Could not copy. Download the notes instead."); } }}><Copy className="size-4" /> Copy</Button><Button variant="outline" size="sm" onClick={downloadNotes}><Download className="size-4" /> Download</Button></div></div>
      <p className="text-base leading-8"><MathText>{notes.summary}</MathText></p>
      {notes.sections.map((section, i) => <section key={i} className="space-y-3"><h4 className="text-lg font-semibold">{section.heading}</h4><ul className="list-disc space-y-2 pl-5">{section.points.map((point, j) => <li key={j} className="text-base leading-8"><MathText>{point}</MathText></li>)}</ul></section>)}
      {notes.keyTerms.length > 0 && <section className="space-y-3"><h4 className="text-lg font-semibold">Key terms</h4><dl className="space-y-3">{notes.keyTerms.map((item, i) => <div key={i}><dt className="font-medium"><MathText>{item.term}</MathText></dt><dd className="leading-8 text-muted-foreground"><MathText>{item.definition}</MathText></dd></div>)}</dl></section>}
      {notes.revisionQuestions.length > 0 && <section className="space-y-3"><h4 className="text-lg font-semibold">Revision questions</h4>{notes.revisionQuestions.map((item, i) => <details key={i} className="border-b pb-3"><summary className="cursor-pointer font-medium leading-7"><MathText>{item.question}</MathText></summary><p className="mt-2 leading-8 text-muted-foreground"><MathText>{item.answer}</MathText></p></details>)}</section>}
    </article>}
  </section>;
}
