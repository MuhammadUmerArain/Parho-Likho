import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, NoObjectGeneratedError } from "ai";
import { searchYouTubeLectures } from "./youtube.server";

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

export type VideoSuggestion = {
  title: string;
  channel: string;
  query: string;
  videoId?: string;
};

export type TopicRecommendation = {
  topic: string;
  subject: string;
  reason: string;
  priority: "high" | "medium" | "low";
  videos: VideoSuggestion[];
  searchQuery?: string;
  videoError?: string | null;
};

export type LectureRecommendations = {
  hasData: boolean;
  summary: string;
  topics: TopicRecommendation[];
};

export const getRecommendedLectures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(() => ({}))
  .handler(async ({ context }): Promise<LectureRecommendations> => {
    const { supabase, userId } = context;
    const { data: attempts, error } = await supabase
      .from("test_attempts")
      .select("score, submitted_at, analysis, mock_tests(subject, topic, difficulty)")
      .eq("student_id", userId)
      .order("submitted_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);

    if (!attempts?.length) {
      return {
        hasData: false,
        summary: "Take an AI mock test first — your weak topics will unlock personalised video lectures here.",
        topics: [],
      };
    }

    const summarized = attempts.map((a) => {
      const mt = a.mock_tests as unknown as { subject?: string; topic?: string | null; difficulty?: string } | null;
      const an = a.analysis as unknown as {
        weaknesses?: string[];
        strengths?: string[];
        per_question?: Array<{ correct?: boolean; topic?: string; question?: string }>;
      } | null;
      return {
        subject: mt?.subject ?? "General",
        topic: mt?.topic ?? null,
        difficulty: mt?.difficulty ?? "",
        score: Number(a.score),
        weaknesses: an?.weaknesses ?? [],
        missed: (an?.per_question ?? [])
          .filter((q) => q && q.correct === false)
          .slice(0, 15)
          .map((q) => q.topic || q.question)
          .filter(Boolean),
      };
    });

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3.6-flash");

    const prompt = `You are an exam-prep coach for Pakistani competitive-exam students (MDCAT, ECAT, NUST, CSS).
From the mock-test history below, find the student's weakest topics and recommend YouTube lectures for each.

Return ONLY JSON in this exact shape:
{
  "summary": "1-2 sentences on what to focus on next",
  "topics": [
    {
      "topic": "specific concept, e.g. Thermodynamics - Entropy",
      "subject": "subject name",
      "reason": "one short line on why this is weak",
      "priority": "high" | "medium" | "low",
      "videos": [
        { "title": "realistic lecture title", "channel": "well-known educational YouTube channel", "query": "exact YouTube search phrase to find this lecture" }
      ]
    }
  ]
}
Rules: at most 6 topics, ordered weakest first. Exactly 3 videos per topic. Never invent video URLs — only titles, channels and search queries.

Mock test history (newest first):
${JSON.stringify(summarized, null, 2)}`;

    type Parsed = { summary?: string; topics?: TopicRecommendation[] } | null;
    let parsed: Parsed = null;
    try {
      const { text } = await generateText({ model, prompt });
      parsed = safeParseJson(text) as Parsed;
    } catch (e) {
      if (NoObjectGeneratedError.isInstance(e)) {
        parsed = safeParseJson(e.text ?? "") as Parsed;
      } else {
        throw e;
      }
    }

    const parsedTopics = parsed?.topics;
    const topics: TopicRecommendation[] = Array.isArray(parsedTopics)
      ? parsedTopics.slice(0, 6).map((t) => ({
          topic: String(t?.topic ?? "Topic"),
          subject: String(t?.subject ?? "General"),
          reason: String(t?.reason ?? ""),
          priority: (["high", "medium", "low"].includes(String(t?.priority)) ? t.priority : "medium") as
            | "high"
            | "medium"
            | "low",
          videos: Array.isArray(t?.videos)
            ? t.videos.slice(0, 3).map((v) => ({
                title: String(v?.title ?? "Lecture"),
                channel: String(v?.channel ?? "YouTube"),
                query: String(v?.query ?? `${t?.subject ?? ""} ${t?.topic ?? ""} lecture`),
              }))
            : [],
        }))
      : [];

    const youtubeKey = process.env.YOUTUBE_API_KEY;
    const resolvedTopics = await Promise.all(topics.map(async (topic) => {
      // Search by the observed weak concept, not AI-invented titles or channels.
      const searchQuery = `${topic.subject} ${topic.topic} lecture Urdu English`.slice(0, 250);
      const result = youtubeKey
        ? await searchYouTubeLectures(searchQuery, youtubeKey)
        : { videos: [], error: "YouTube video search is not connected. Search this topic on YouTube instead." };
      return {
        ...topic,
        searchQuery,
        videoError: result.error,
        videos: result.videos.map((video) => ({ ...video, query: searchQuery })),
      };
    }));

    return {
      hasData: true,
      summary: parsed?.summary ?? "Focus on your weakest topics below.",
      topics: resolvedTopics,
    };
  });
