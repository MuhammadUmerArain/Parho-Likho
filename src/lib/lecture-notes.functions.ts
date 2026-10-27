import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { lectureNotesInputSchema } from "./lecture-notes";

export const generateLectureNotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => lectureNotesInputSchema.parse(input))
  .handler(async ({ data }) => {
    let transcript = data.transcript ?? "";
    // Automatic mode: pull the video's real captions server-side so the
    // student never has to paste anything. A pasted transcript always wins.
    if (transcript.trim().length < 80 && data.videoId) {
      const key = process.env.SUPADATA_API_KEY;
      if (!key) throw new Error("Automatic notes are not connected yet.");
      const { fetchYouTubeTranscript } = await import("./transcript.server");
      const result = await fetchYouTubeTranscript(data.videoId, key);
      if (!result.transcript) throw new Error(result.error ?? "No transcript is available for this video.");
      transcript = result.transcript.content;
    }
    const { makeLectureNotes } = await import("./lecture-notes.server");
    return makeLectureNotes({ title: data.title, transcript, language: data.language });
  });
