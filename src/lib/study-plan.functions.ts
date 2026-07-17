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

export type StudyPlanDay = {
  day: string;
  focus: string;
  tasks: string[];
  duration_minutes: number;
};

export type StudyPlan = {
  summary: string;
  weekly_goals: string[];
  days: StudyPlanDay[];
  recommendations: string[];
  generated_at: string;
};

export const getStudyPlan = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StudyPlan | null> => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("study_plans")
      .select("plan, generated_at")
      .eq("student_id", userId)
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const plan = data.plan as unknown as StudyPlan;
    return { ...plan, generated_at: data.generated_at };
  });

export const generateStudyPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(() => ({}))
  .handler(async ({ context }): Promise<StudyPlan> => {
    const { supabase, userId } = context;

    const [profileRes, attemptsRes] = await Promise.all([
      supabase.from("profiles").select("exam_target, level").eq("id", userId).maybeSingle(),
      supabase
        .from("test_attempts")
        .select("score, submitted_at, analysis, mock_tests(subject, topic, difficulty)")
        .eq("student_id", userId)
        .order("submitted_at", { ascending: false })
        .limit(30),
    ]);

    if (profileRes.error) throw new Error(profileRes.error.message);
    if (attemptsRes.error) throw new Error(attemptsRes.error.message);

    const profile = profileRes.data;
    const attempts = attemptsRes.data ?? [];

    const summarized = attempts.map((a) => {
      const mt = a.mock_tests as unknown as { subject?: string; topic?: string | null; difficulty?: string } | null;
      const an = a.analysis as unknown as { strengths?: string[]; weaknesses?: string[] } | null;
      return {
        subject: mt?.subject ?? "Unknown",
        topic: mt?.topic ?? null,
        difficulty: mt?.difficulty ?? "",
        score: Number(a.score),
        strengths: an?.strengths ?? [],
        weaknesses: an?.weaknesses ?? [],
      };
    });

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-2.5-flash");

    const prompt = `You are an exam coach for Parho Likho. Build a focused 7-day study plan for a student preparing for competitive exams.

Student profile:
- Target exam: ${profile?.exam_target ?? "Not set"}
- Level: ${profile?.level ?? "Not set"}

Recent mock test performance (newest first, up to 30):
${JSON.stringify(summarized, null, 2)}

Return ONLY JSON in this exact shape:
{
  "summary": "2-3 sentence overview of what this week's plan targets",
  "weekly_goals": ["3-5 concrete outcomes for the week"],
  "days": [
    {
      "day": "Day 1 - Monday",
      "focus": "Primary subject/topic for the day",
      "tasks": ["3-5 specific study tasks (e.g. 'Solve 20 MCQs on Kinematics', 'Watch chapter 3 lecture', 'Review weak areas from last mock')"],
      "duration_minutes": 120
    }
    // exactly 7 days
  ],
  "recommendations": ["3-5 general tips tailored to the student's weaknesses"]
}

Prioritize weak subjects/topics from attempts. Balance across the subjects the student needs. Include one lighter review day. Keep tasks specific and actionable.`;

    let parsed: StudyPlan | null = null;
    try {
      const { text } = await generateText({ model, prompt });
      parsed = safeParseJson(text) as StudyPlan | null;
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e)) {
        parsed = safeParseJson(e.text ?? "") as StudyPlan | null;
      } else {
        throw e;
      }
    }

    if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
      throw new Error("Failed to generate study plan. Please try again.");
    }

    const plan: StudyPlan = {
      summary: parsed.summary ?? "",
      weekly_goals: Array.isArray(parsed.weekly_goals) ? parsed.weekly_goals.slice(0, 6) : [],
      days: parsed.days.slice(0, 7).map((d) => ({
        day: d.day ?? "",
        focus: d.focus ?? "",
        tasks: Array.isArray(d.tasks) ? d.tasks.slice(0, 8) : [],
        duration_minutes: Number(d.duration_minutes) || 90,
      })),
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.slice(0, 6) : [],
      generated_at: new Date().toISOString(),
    };

    const { error: insertError } = await supabase
      .from("study_plans")
      .insert({ student_id: userId, plan: plan as never });
    if (insertError) throw new Error(insertError.message);

    return plan;
  });
