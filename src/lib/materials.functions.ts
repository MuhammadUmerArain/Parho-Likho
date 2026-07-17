import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";

const VerifyInput = z.object({
  materialId: z.string().uuid(),
});

const MAX_BYTES = 8 * 1024 * 1024; // cap AI payload to 8 MB
const SUPPORTED_MIME_PREFIXES = ["application/pdf", "image/", "text/"];

function safeParseJson(text: string): unknown {
  const t = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  return null;
}

const TYPE_LABEL: Record<string, string> = {
  past_paper: "Past Paper",
  notes: "Notes",
  guide: "Guide",
};

export const verifyMaterial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => VerifyInput.parse(d))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    // Fetch material as the caller (RLS enforced)
    const { data: mat, error } = await context.supabase
      .from("materials")
      .select("id, uploader_id, title, description, subject, type, file_path")
      .eq("id", data.materialId)
      .single();
    if (error || !mat) throw new Error("Material not found");
    if (mat.uploader_id !== context.userId) throw new Error("Not allowed");
    if (!mat.file_path) throw new Error("No file to verify");

    // Download the file via admin client (private bucket)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const dl = await supabaseAdmin.storage.from("materials").download(mat.file_path);
    if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "Download failed");
    const blob = dl.data;
    const mediaType = blob.type || "application/octet-stream";

    const declared = `Title: ${mat.title}
Type: ${TYPE_LABEL[mat.type] ?? mat.type}
Subject: ${mat.subject ?? "(unspecified)"}
Description: ${mat.description ?? "(none)"}`;

    const prompt = `You are a strict content verifier for a study-materials library. A student uploaded a file and declared this metadata:

${declared}

Inspect the ACTUAL file contents and decide whether they genuinely match ALL of the declared metadata:
- Subject: the document must clearly be about the declared subject. A file about a different subject is a MISMATCH, even if it is educational.
- Type: "Past Paper" = an actual exam/question paper with questions (and optionally marks/time). "Notes" = study notes/explanations on the topic. "Guide" = a structured study guide. If the document is a resume, invoice, random article, blank/near-empty, or any unrelated document, it is a MISMATCH.
- Title: should plausibly describe the contents.

Be STRICT. Do NOT give the benefit of the doubt. If you cannot clearly see subject-matter content matching the declared subject AND document type, return matches=false.

Return STRICT JSON only, no prose, no markdown:
{"matches": true|false, "confidence": 0..1, "reason": "one short sentence citing what you saw in the file"}`;

    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-2.5-flash");

    let verdict: { matches: boolean; confidence: number; reason: string } | null = null;
    let contentInspected = false;

    const canSendFile =
      blob.size <= MAX_BYTES &&
      SUPPORTED_MIME_PREFIXES.some((p) => mediaType.startsWith(p));

    if (canSendFile) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const res = await generateText({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "file", data: bytes, mediaType },
            ],
          },
        ],
      });
      const parsed = safeParseJson(res.text);
      if (parsed && typeof parsed === "object") verdict = parsed as any;
      contentInspected = true;
    } else {
      // Cannot inspect contents — do NOT auto-verify. Mark as mismatch/needs review.
      verdict = {
        matches: false,
        confidence: 0,
        reason: `File contents could not be inspected (type "${mediaType}", size ${blob.size} bytes). Please upload PDF, image, or text.`,
      };
    }

    if (!verdict || typeof verdict.matches !== "boolean") {
      throw new Error("AI verification failed");
    }

    const confidence = Math.max(0, Math.min(1, Number(verdict.confidence) || 0));
    // Require both a positive verdict AND reasonable confidence to mark as verified.
    const status = verdict.matches && contentInspected && confidence >= 0.6 ? "verified" : "mismatch";
    const note = String(verdict.reason ?? "").slice(0, 500);


    const upd = await context.supabase
      .from("materials")
      .update({
        verification_status: status,
        verification_confidence: confidence,
        verification_note: note,
      })
      .eq("id", mat.id);
    if (upd.error) throw new Error(upd.error.message);

    return { status, confidence, note };
  });
