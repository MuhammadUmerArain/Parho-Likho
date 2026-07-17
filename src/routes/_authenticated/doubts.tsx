import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles, Send, Loader2, RotateCcw, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/doubts")({
  component: DoubtsPage,
});

type Msg = { id: string; role: "user" | "assistant"; content: string };

const STORAGE_KEY = "pl-doubts";
const SUGGESTIONS = [
  "Explain projectile motion with an example",
  "How do I solve quadratic inequalities?",
  "Difference between mitosis and meiosis",
  "Balance: KMnO₄ + HCl → KCl + MnCl₂ + Cl₂ + H₂O",
];

function DoubtsPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw));
    } catch {}
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); } catch {}
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || streaming) return;
    const userMsg: Msg = { id: crypto.randomUUID(), role: "user", content: q };
    const asstId = crypto.randomUUID();
    const next = [...messages, userMsg];
    setMessages([...next, { id: asstId, role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortRef.current.signal,
        body: JSON.stringify({
          messages: next.map((m) => ({
            id: m.id,
            role: m.role,
            parts: [{ type: "text", text: m.content }],
          })),
        }),
      });
      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        throw new Error(errText || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((prev) => prev.map((m) => (m.id === asstId ? { ...m, content: acc } : m)));
      }
    } catch (e: unknown) {
      const err = e as { name?: string; message?: string };
      if (err.name === "AbortError") return;
      toast.error("Couldn't reach the tutor", { description: err.message });
      setMessages((prev) => prev.filter((m) => m.id !== asstId));
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  };

  const stop = () => abortRef.current?.abort();
  const reset = () => {
    if (streaming) stop();
    setMessages([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col gap-4 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Sparkles className="size-5 text-primary" />
            Instant Doubt Solver
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Ask any subject question — get a worked, step-by-step answer.</p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={reset} disabled={streaming}>
            <RotateCcw className="size-3.5 mr-1.5" /> New chat
          </Button>
        )}
      </div>

      <Card className="flex-1 overflow-hidden bg-card/60 backdrop-blur">
        <div ref={scrollRef} className="h-full overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center gap-4 py-10">
              <div className="grid size-14 place-items-center rounded-2xl bg-gradient-gold shadow-gold">
                <Bot className="size-7 text-gold-foreground" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold">Stuck on something?</p>
                <p className="text-sm text-muted-foreground mt-1">Try one of these, or type your own question below.</p>
              </div>
              <div className="grid gap-2 w-full max-w-md">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-left text-sm rounded-lg border border-border/70 bg-background/60 px-3 py-2 hover:border-primary/60 hover:bg-accent/10 transition"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={cn("flex gap-3 animate-fade-in", m.role === "user" ? "flex-row-reverse" : "")}>
                <div className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full",
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-gradient-gold text-gold-foreground",
                )}>
                  {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
                </div>
                <div className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-tr-sm"
                    : "bg-muted/60 text-foreground rounded-tl-sm",
                )}>
                  {m.role === "assistant" ? (
                    m.content ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-2 prose-pre:my-2 prose-headings:mt-3 prose-headings:mb-1">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    )
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex items-end gap-2"
      >
        <Textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          placeholder="Ask your doubt… (Shift + Enter for a new line)"
          rows={1}
          className="min-h-11 resize-none bg-card/70 backdrop-blur"
        />
        {streaming ? (
          <Button type="button" variant="secondary" onClick={stop}>Stop</Button>
        ) : (
          <Button type="submit" disabled={!input.trim()}>
            <Send className="size-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
