import { parseYouTubeResults, type YouTubeVideo } from "./youtube";

export async function searchYouTubeLectures(query: string, key: string): Promise<{ videos: YouTubeVideo[]; error: string | null }> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.search = new URLSearchParams({
    key, part: "snippet", type: "video", q: query.slice(0, 250), maxResults: "3",
    videoEmbeddable: "true", videoSyndicated: "true", safeSearch: "strict", relevanceLanguage: "ur",
  }).toString();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      // Never log the URL: its query string contains the private API key.
      console.error("YouTube search failed", { status: response.status });
      return { videos: [], error: response.status === 403 || response.status === 429
        ? "YouTube video search is unavailable right now. You can still search this topic on YouTube."
        : "Videos could not be loaded. You can still search this topic on YouTube." };
    }
    return { videos: parseYouTubeResults(await response.json()), error: null };
  } catch {
    return { videos: [], error: "YouTube did not respond. You can still search this topic on YouTube." };
  }
}