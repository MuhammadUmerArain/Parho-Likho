import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";

const VerifyInput = z.object({ cvPath: z.string().min(1) });

const MAX_BYTES = 8 * 1024 * 1024;
const SUPPORTED = ["application/pdf", "image/", "text/"];

function safeParseJson(text: string): unknown {
  const t = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  return null;
}

export const verifyTeacherCv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => VerifyInput.parse(d))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    // Must be a teacher
    const { data: isTeacher } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "teacher",
    });
    if (!isTeacher) throw new Error("Only teachers can submit a CV");

    // Path must live under the caller's folder
    if (!data.cvPath.startsWith(`${context.userId}/`)) {
      throw new Error("Invalid CV path");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const dl = await supabaseAdmin.storage.from("teacher-cvs").download(data.cvPath);
    if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "Download failed");
    const blob = dl.data;
    const mediaType = blob.type || "application/octet-stream";

    const canSend =
      blob.size <= MAX_BYTES && SUPPORTED.some((p) => mediaType.startsWith(p));

    const prompt = `You are a STRICT verifier of teacher CVs / résumés for an educational platform in Pakistan (competitive-exam prep: MDCAT, ECAT, NUST, NED, FAST, LUMS, IBA, CSS).

Inspect the actual file and decide whether it is a legitimate CV/résumé of a person qualified to teach. It MUST clearly contain:
1) Full name and contact details.
2) Academic qualifications (degrees, institutions, years) at least at bachelor's level in a relevant field, OR clearly documented teaching experience.
3) Teaching / tutoring / academic experience OR strong subject expertise relevant to school/college-level exam prep.

REJECT (matches=false) if the file is:
- Not a CV/résumé (e.g. a random article, past paper, notes, invoice, ID card, blank page).
- A CV of someone with no academic credentials AND no teaching/subject experience.
- Obviously fake, joke, or AI-generated placeholder ("Lorem ipsum", "John Doe" only, empty sections).
- Unreadable / image with no extractable text / near-empty.

Return STRICT JSON only, no prose, no markdown:
{"matches": true|false, "confidence": 0..1, "reason": "one short sentence citing what you saw"}`;

    let verdict: { matches: boolean; confidence: number; reason: string } | null = null;
    let inspected = false;

    if (canSend) {
      const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
      const gateway = createLovableAiGatewayProvider(key);
      const model = gateway("google/gemini-2.5-flash");
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const res = await generateText({
        model,
        messages: [
          { role: "user", content: [
            { type: "text", text: prompt },
            { type: "file", data: bytes, mediaType },
          ]},
        ],
      });
      const parsed = safeParseJson(res.text);
      if (parsed && typeof parsed === "object") verdict = parsed as any;
      inspected = true;
    } else {
      verdict = {
        matches: false,
        confidence: 0,
        reason: `File could not be inspected (type "${mediaType}", size ${blob.size} bytes). Please upload a PDF or image.`,
      };
    }

    if (!verdict || typeof verdict.matches !== "boolean") {
      throw new Error("AI verification failed");
    }

    const confidence = Math.max(0, Math.min(1, Number(verdict.confidence) || 0));
    const status = verdict.matches && inspected && confidence >= 0.7 ? "verified" : "rejected";
    const note = String(verdict.reason ?? "").slice(0, 500);

    const upd = await context.supabase
      .from("profiles")
      .update({
        cv_path: data.cvPath,
        cv_status: status,
        cv_note: note,
        cv_confidence: confidence,
        cv_submitted_at: new Date().toISOString(),
      })
      .eq("id", context.userId);
    if (upd.error) throw new Error(upd.error.message);

    return { status, confidence, note };
  });
