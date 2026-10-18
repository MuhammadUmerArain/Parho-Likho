import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { lectureNotesInputSchema } from "./lecture-notes";

export const generateLectureNotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => lectureNotesInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { makeLectureNotes } = await import("./lecture-notes.server");
    return makeLectureNotes(data);
  });