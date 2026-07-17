import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, NoObjectGeneratedError } from "ai";
import { z } from "zod";

export type QuizQuestion = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

function safeParseJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(trimmed); } catch {
    const a = trimmed.indexOf("{"); const b = trimmed.lastIndexOf("}");
    if (a >= 0 && b > a) { try { return JSON.parse(trimmed.slice(a, b + 1)); } catch { return null; } }
    return null;
  }
}

const Input = z.object({
  subject: z.string().min(1),
  difficulty: z.string().default("Intermediate"),
  count: z.number().int().min(5).max(15).default(10),
});

export const generateQuizGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const model = createLovableAiGatewayProvider(key)("google/gemini-2.5-flash");

    const prompt = `Generate ${data.count} SHORT rapid-fire quiz MCQs on "${data.subject}" at ${data.difficulty} difficulty for a Pakistani competitive exam student.
Rules:
- Each question <= 25 words. Suitable to answer in ~15 seconds.
- Exactly 4 short options (each <= 8 words).
- Mix of concept recall and quick calculation.
- Return ONLY JSON: {"questions":[{"question":"","options":["","","",""],"correct_index":0,"explanation":"one short line"}]}`;

    let questions: QuizQuestion[] = [];
    try {
      const { text } = await generateText({ model, prompt });
      const parsed = safeParseJson(text) as { questions?: QuizQuestion[] } | null;
      if (parsed?.questions?.length) questions = parsed.questions;
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e)) {
        const parsed = safeParseJson(e.text ?? "") as { questions?: QuizQuestion[] } | null;
        if (parsed?.questions?.length) questions = parsed.questions;
      } else throw e;
    }

    questions = questions.filter(q =>
      q && typeof q.question === "string" &&
      Array.isArray(q.options) && q.options.length === 4 &&
      typeof q.correct_index === "number" && q.correct_index >= 0 && q.correct_index < 4
    ).slice(0, data.count);

    if (!questions.length) throw new Error("Could not generate quiz. Try again.");
    return { questions };
  });
