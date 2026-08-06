import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, NoObjectGeneratedError } from "ai";
import { z } from "zod";

type Question = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

type MockTest = {
  id: string;
  subject: string;
  topic: string | null;
  difficulty: string;
  questions: Question[];
  created_at: string;
};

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

const GenerateInput = z.object({
  subject: z.string().min(1),
  topic: z.string().optional().default(""),
  difficulty: z.string().min(1),
  exam: z.string().optional().default(""),
  count: z.number().int().min(3).max(100).default(10),
});

export const generateMockTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => GenerateInput.parse(data))
  .handler(async ({ data, context }) => {
    const FREE_LIMIT = 3;
    const { data: isPro } = await context.supabase.rpc("has_active_pro", { _user_id: context.userId });
    if (!isPro) {
      const { count } = await context.supabase
        .from("mock_tests")
        .select("id", { count: "exact", head: true })
        .eq("student_id", context.userId);
      if ((count ?? 0) >= FREE_LIMIT) {
        throw new Error(
          `Free plan limit reached (${FREE_LIMIT} AI mock tests). Upgrade to Pro from the Subscription page to keep going.`,
        );
      }
    }

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-2.5-flash");

    const buildPrompt = (n: number, startIndex: number) =>
      `You are an expert setter for competitive exams${
        data.exam ? ` (target exam: ${data.exam})` : ""
      }. Generate ${n} multiple-choice questions on the subject "${data.subject}"${
        data.topic ? ` focused on the topic "${data.topic}"` : ""
      } at ${data.difficulty} difficulty. These are questions ${startIndex + 1} through ${startIndex + n} of a ${data.count}-question test — make them distinct from typical earlier questions and cover varied subtopics.

Return ONLY valid JSON in this exact shape (no markdown, no commentary):
{
  "questions": [
    {
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correct_index": 0,
      "explanation": "brief reason"
    }
  ]
}

Rules:
- Exactly 4 options per question.
- correct_index is 0-based index into options.
- Keep questions concise and unambiguous.`;

    function extractQuestions(text: string): Question[] {
      const parsed = safeParseJson(text) as { questions?: Question[] } | null;
      if (parsed?.questions?.length) return parsed.questions;
      // Fallback: parse individual question objects from possibly-truncated JSON.
      const results: Question[] = [];
      const regex = /\{\s*"question"\s*:[\s\S]*?"explanation"\s*:\s*"[^"]*"\s*\}/g;
      const matches = text.match(regex) ?? [];
      for (const m of matches) {
        try {
          const q = JSON.parse(m) as Question;
          if (q && Array.isArray(q.options) && q.options.length === 4) results.push(q);
        } catch {
          // skip
        }
      }
      return results;
    }

    async function generateBatch(n: number, startIndex: number): Promise<Question[]> {
      try {
        const { text } = await generateText({
          model,
          prompt: buildPrompt(n, startIndex),
          maxOutputTokens: 8192,
        });
        return extractQuestions(text);
      } catch (error) {
        if (NoObjectGeneratedError.isInstance(error)) {
          return extractQuestions(error.text ?? "");
        }
        console.error("generateBatch failed:", error);
        return [];
      }
    }

    // Chunk large requests to avoid output-token truncation.
    const CHUNK = 10;
    let questions: Question[] = [];
    let failures = 0;
    while (questions.length < data.count && failures < 3) {
      const remaining = data.count - questions.length;
      const n = Math.min(CHUNK, remaining);
      const batch = await generateBatch(n, questions.length);
      if (!batch.length) {
        failures += 1;
        continue;
      }
      failures = 0;
      questions = questions.concat(batch).slice(0, data.count);
    }


    questions = questions
      .filter(
        (q) =>
          q &&
          typeof q.question === "string" &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.correct_index === "number" &&
          q.correct_index >= 0 &&
          q.correct_index < 4,
      )
      .slice(0, data.count);

    if (!questions.length) {
      throw new Error("The AI could not generate a valid test. Please try again.");
    }

    const { supabase, userId } = context;
    const { data: inserted, error } = await supabase
      .from("mock_tests")
      .insert({
        student_id: userId,
        subject: data.subject,
        topic: data.topic || null,
        difficulty: data.difficulty,
        questions: questions as unknown as never,
      })
      .select("id, subject, topic, difficulty, questions, created_at")
      .single();

    if (error) throw new Error(error.message);
    return inserted as unknown as MockTest;
  });

const SubmitInput = z.object({
  testId: z.string().uuid(),
  answers: z.array(z.number().int().min(-1).max(10)),
});

export const submitMockTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => SubmitInput.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: test, error: testErr } = await supabase
      .from("mock_tests")
      .select("id, subject, topic, difficulty, questions, student_id")
      .eq("id", data.testId)
      .single();
    if (testErr || !test) throw new Error(testErr?.message ?? "Test not found");
    if (test.student_id !== userId) throw new Error("Not your test");

    const questions = (test.questions as unknown as Question[]) ?? [];
    let correct = 0;
    const perQuestion = questions.map((q, i) => {
      const chosen = data.answers[i] ?? -1;
      const isCorrect = chosen === q.correct_index;
      if (isCorrect) correct += 1;
      return {
        question: q.question,
        chosen,
        correct_index: q.correct_index,
        is_correct: isCorrect,
        explanation: q.explanation,
      };
    });
    const total = questions.length;
    const score = total ? Number(((correct / total) * 100).toFixed(2)) : 0;

    // AI-driven analysis
    let analysis: {
      summary: string;
      strengths: string[];
      weaknesses: string[];
      recommendations: string[];
    } = { summary: "", strengths: [], weaknesses: [], recommendations: [] };

    try {
      const key = process.env.LOVABLE_API_KEY;
      if (key) {
        const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway("google/gemini-2.5-flash");
        const prompt = `A student took a mock test on ${test.subject}${
          test.topic ? ` (topic: ${test.topic})` : ""
        } at ${test.difficulty} difficulty and scored ${correct}/${total} (${score}%).

Here are the per-question results:
${perQuestion
  .map(
    (r, i) =>
      `Q${i + 1}: ${r.question}\nAnswered: ${r.chosen === -1 ? "skipped" : `option ${r.chosen}`}, Correct: option ${r.correct_index}, ${r.is_correct ? "CORRECT" : "WRONG"}`,
  )
  .join("\n\n")}

Return ONLY JSON:
{
  "summary": "1-2 sentence summary of performance",
  "strengths": ["topic or concept the student got right", "..."],
  "weaknesses": ["topic or concept the student got wrong", "..."],
  "recommendations": ["specific next study action", "..."]
}
Keep each list to at most 4 short bullet points.`;

        const { text } = await generateText({ model, prompt });
        const parsed = safeParseJson(text) as typeof analysis | null;
        if (parsed && typeof parsed.summary === "string") {
          analysis = {
            summary: parsed.summary,
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 6) : [],
            weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 6) : [],
            recommendations: Array.isArray(parsed.recommendations)
              ? parsed.recommendations.slice(0, 6)
              : [],
          };
        }
      }
    } catch (e) {
      console.error("Analysis generation failed:", e);
    }

    const { data: attempt, error: attErr } = await supabase
      .from("test_attempts")
      .insert({
        test_id: test.id,
        student_id: userId,
        answers: data.answers as unknown as never,
        score,
        analysis: { per_question: perQuestion, ...analysis } as unknown as never,
      })
      .select("id, score, analysis, submitted_at")
      .single();

    if (attErr) throw new Error(attErr.message);
    return attempt;
  });
