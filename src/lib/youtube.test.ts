import { describe, expect, test } from "bun:test";
import { parseYouTubeResults, youtubeEmbedUrl, youtubeSearchUrl } from "./youtube";

describe("YouTube video recommendations", () => {
  test("uses actual provider video IDs, titles and channels", () => {
    expect(parseYouTubeResults({ items: [{ id: { videoId: "l3bp8LOl2kY" }, snippet: { title: "Equations &amp; Algebra", channelTitle: "Maths" } }] }))
      .toEqual([{ videoId: "l3bp8LOl2kY", title: "Equations & Algebra", channel: "Maths" }]);
  });
  test("rejects missing and invalid IDs and removes duplicate videos", () => {
    const item = { id: { videoId: "l3bp8LOl2kY" }, snippet: { title: "Maths", channelTitle: "Tutor" } };
    expect(parseYouTubeResults({ items: [item, item, { id: { videoId: "../unsafe" } }, { id: { channelId: "channel" } }] })).toHaveLength(1);
  });
  test("only builds embedded players for valid video IDs", () => {
    expect(youtubeEmbedUrl("l3bp8LOl2kY")).toBe("https://www.youtube-nocookie.com/embed/l3bp8LOl2kY?rel=0&playsinline=1");
    expect(youtubeEmbedUrl("https://example.com")).toBeNull();
  });
  test("encodes a weak topic into the YouTube fallback search", () => {
    expect(youtubeSearchUrl("Physics & entropy")).toBe("https://www.youtube.com/results?search_query=Physics%20%26%20entropy");
  });
});