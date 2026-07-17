import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, NoObjectGeneratedError } from "ai";

function safeParseJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const first = trimmed.indexOf("{");
    const last = trimmed.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(trimmed.slice(first, last + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

type Overall = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
};

export const generateOverallAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(() => ({}))
  .handler(async ({ context }): Promise<Overall> => {
    const { supabase, userId } = context;
    const { data: attempts, error } = await supabase
      .from("test_attempts")
      .select("score, submitted_at, analysis, mock_tests(subject, topic, difficulty)")
      .eq("student_id", userId)
      .order("submitted_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    if (!attempts?.length) {
      return {
        summary: "No attempts yet — take a mock test to get analysis.",
        strengths: [],
        weaknesses: [],
        recommendations: [],
      };
    }

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-2.5-flash");

    const summarized = attempts.map((a) => {
      const mt = a.mock_tests as unknown as { subject?: string; topic?: string | null; difficulty?: string } | null;
      const an = a.analysis as unknown as { strengths?: string[]; weaknesses?: string[] } | null;
      return {
        subject: mt?.subject ?? "Unknown",
        topic: mt?.topic ?? null,
        difficulty: mt?.difficulty ?? "",
        score: Number(a.score),
        date: a.submitted_at,
        strengths: an?.strengths ?? [],
        weaknesses: an?.weaknesses ?? [],
      };
    });

    const prompt = `You are an exam coach. Analyze this student's mock test history and return ONLY JSON:
{
  "summary": "2-3 sentence overall assessment (mention subjects, trend, level)",
  "strengths": ["short bullet", "..."],
  "weaknesses": ["short bullet", "..."],
  "recommendations": ["specific next study action", "..."]
}
Keep each list to at most 5 bullets.

Attempts (newest first):
${JSON.stringify(summarized, null, 2)}`;

    let parsed: Overall | null = null;
    try {
      const { text } = await generateText({ model, prompt });
      parsed = safeParseJson(text) as Overall | null;
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e)) {
        parsed = safeParseJson(e.text ?? "") as Overall | null;
      } else {
        throw e;
      }
    }

    return {
      summary: parsed?.summary ?? "Analysis unavailable.",
      strengths: Array.isArray(parsed?.strengths) ? parsed!.strengths.slice(0, 6) : [],
      weaknesses: Array.isArray(parsed?.weaknesses) ? parsed!.weaknesses.slice(0, 6) : [],
      recommendations: Array.isArray(parsed?.recommendations) ? parsed!.recommendations.slice(0, 6) : [],
    };
  });
