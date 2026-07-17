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

function normalizeCnic(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/\D+/g, "");
  if (digits.length !== 13) return null;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function ageFromDob(dob: string): number | null {
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export const verifyTeacherCv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => VerifyInput.parse(d))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const { data: isTeacher } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "teacher",
    });
    if (!isTeacher) throw new Error("Only teachers can submit a CV");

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
4) A Pakistani CNIC number (13 digits, usually formatted xxxxx-xxxxxxx-x).
5) A date of birth (DOB) — in ISO YYYY-MM-DD if possible.

REJECT (matches=false) if the file is:
- Not a CV/résumé (random article, past paper, notes, invoice, ID card, blank page).
- Missing CNIC or DOB.
- A CV of someone with no academic credentials AND no teaching/subject experience.
- Obviously fake, joke, or placeholder ("Lorem ipsum", "John Doe" only, empty sections).
- Unreadable / near-empty.

Return STRICT JSON only, no prose, no markdown:
{"matches": true|false, "confidence": 0..1, "reason": "one short sentence citing what you saw", "cnic": "xxxxx-xxxxxxx-x or null", "dob": "YYYY-MM-DD or null"}`;

    type Verdict = {
      matches: boolean;
      confidence: number;
      reason: string;
      cnic?: string | null;
      dob?: string | null;
    };
    let verdict: Verdict | null = null;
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
      if (parsed && typeof parsed === "object") verdict = parsed as Verdict;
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
    const cnic = normalizeCnic(verdict.cnic);
    const dob = typeof verdict.dob === "string" ? verdict.dob : null;
    const age = dob ? ageFromDob(dob) : null;

    let status: "verified" | "rejected" =
      verdict.matches && inspected && confidence >= 0.7 ? "verified" : "rejected";
    let note = String(verdict.reason ?? "").slice(0, 500);

    if (status === "verified") {
      if (!cnic) {
        status = "rejected";
        note = "Could not find a valid 13-digit CNIC on the CV. Please include your CNIC clearly.";
      } else if (age === null) {
        status = "rejected";
        note = "Could not find your date of birth on the CV. Please include DOB clearly.";
      } else if (age < 18) {
        status = "rejected";
        note = `Applicants must be 18 or older (found age ${age} from DOB ${dob}).`;
      } else {
        // Uniqueness: no other profile may hold this CNIC
        const dup = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("cnic", cnic)
          .neq("id", context.userId)
          .maybeSingle();
        if (dup.data) {
          status = "rejected";
          note = "This CNIC is already registered with another teacher account.";
        }
      }
    }

    const update: Record<string, unknown> = {
      cv_path: data.cvPath,
      cv_status: status,
      cv_note: note,
      cv_confidence: confidence,
      cv_submitted_at: new Date().toISOString(),
    };
    if (status === "verified") {
      update.cnic = cnic;
      update.cnic_dob = dob;
    }

    const upd = await context.supabase
      .from("profiles")
      .update(update)
      .eq("id", context.userId);
    if (upd.error) {
      // Unique-violation on cnic (race condition)
      if ((upd.error as any).code === "23505") {
        await context.supabase
          .from("profiles")
          .update({ cv_status: "rejected", cv_note: "This CNIC is already registered." })
          .eq("id", context.userId);
        return {
          status: "rejected" as const,
          confidence,
          note: "This CNIC is already registered with another teacher account.",
        };
      }
      throw new Error(upd.error.message);
    }

    return { status, confidence, note };
  });
