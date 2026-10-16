import { z } from "zod";

export const youtubeVideoSchema = z.object({
  id: z.object({ videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/) }),
  snippet: z.object({ title: z.string(), channelTitle: z.string() }),
});

export type YouTubeVideo = {
  videoId: string;
  title: string;
  channel: string;
};

function decodeTitle(value: string) {
  return value.replace(/&(?:amp|quot|#39|lt|gt);/g, (entity) => {
    const entities: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">" };
    return entities[entity] ?? entity;
  });
}

export function parseYouTubeResults(body: unknown): YouTubeVideo[] {
  const parsed = z.object({ items: z.array(z.unknown()).default([]) }).safeParse(body);
  if (!parsed.success) return [];
  const seen = new Set<string>();
  return parsed.data.items.flatMap((item) => {
    const video = youtubeVideoSchema.safeParse(item);
    if (!video.success || seen.has(video.data.id.videoId)) return [];
    seen.add(video.data.id.videoId);
    return [{ videoId: video.data.id.videoId, title: decodeTitle(video.data.snippet.title), channel: decodeTitle(video.data.snippet.channelTitle) }];
  });
}

export function youtubeSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function youtubeEmbedUrl(videoId: string) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`;
}