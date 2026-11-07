import { z } from "zod";

// Supadata returns either plain text or a list of timestamped caption cues.
const transcriptResponseSchema = z.object({
  content: z.union([z.string(), z.array(z.object({ text: z.string() }))]),
  lang: z.string().optional(),
});

export type FetchedTranscript = { content: string; lang: string };

function normalizeTranscriptContent(content: string | Array<{ text: string }>): string {
  if (typeof content === "string") return content;
  return content.map((cue) => cue.text.trim()).filter(Boolean).join(" ");
}

export async function fetchYouTubeTranscript(
  videoId: string,
  key: string,
): Promise<{ transcript: FetchedTranscript | null; error: string | null }> {
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return { transcript: null, error: "This video link is not valid." };
  }
  const url = new URL("https://api.supadata.ai/v1/youtube/transcript");
  url.search = new URLSearchParams({ videoId }).toString();
  try {
    const response = await fetch(url, {
      headers: { "x-api-key": key },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
      // Never log the URL or headers: the request carries the private API key.
      console.error("Supadata transcript request failed", { status: response.status });
      if (response.status === 404) {
        return {
          transcript: null,
          error: "This video has no captions available, so automatic notes are not possible. You can paste the transcript instead.",
        };
      }
      if (response.status === 401 || response.status === 403 || response.status === 429) {
        return { transcript: null, error: "Automatic notes are temporarily unavailable. Try again in a little while." };
      }
      return { transcript: null, error: "Notes could not be fetched for this video. Try again in a moment." };
    }
    const parsed = transcriptResponseSchema.safeParse(await response.json());
    const content = parsed.success ? normalizeTranscriptContent(parsed.data.content).slice(0, 60000) : "";
    if (!parsed.success || content.trim().length < 80) {
      return {
        transcript: null,
        error: "This video has no usable captions. You can paste the transcript instead.",
      };
    }
    return { transcript: { content, lang: parsed.data.lang ?? "unknown" }, error: null };
  } catch {
    return { transcript: null, error: "The transcript service did not respond. Try again in a moment." };
  }
}
