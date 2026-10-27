import { z } from "zod";

export const youtubeIdSchema = z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Invalid video id.");

export const lectureNotesInputSchema = z
  .object({
    title: z.string().trim().max(300),
    transcript: z.string().trim().max(60000, "Please split this lecture into smaller parts (up to 60,000 characters).").optional(),
    videoId: youtubeIdSchema.optional(),
    language: z.enum(["English", "Roman Urdu"]),
  })
  .refine((input) => Boolean(input.videoId) || (input.transcript?.length ?? 0) >= 80, {
    message: "Add at least 80 characters of lecture transcript.",
    path: ["transcript"],
  });

export const lectureNotesSchema = z.object({
  title: z.string(),
  summary: z.string(),
  sections: z.array(z.object({ heading: z.string(), points: z.array(z.string()) })),
  keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })),
  revisionQuestions: z.array(z.object({ question: z.string(), answer: z.string() })),
});

export type LectureNotes = z.infer<typeof lectureNotesSchema>;

export function formatLectureNotes(notes: LectureNotes): string {
  return [
    `# ${notes.title}`, notes.summary,
    ...notes.sections.map((section) => `## ${section.heading}\n${section.points.map((point) => `- ${point}`).join("\n")}`),
    ...(notes.keyTerms.length ? [`## Key terms\n${notes.keyTerms.map((item) => `- ${item.term}: ${item.definition}`).join("\n")}`] : []),
    ...(notes.revisionQuestions.length ? [`## Revision questions\n${notes.revisionQuestions.map((item, index) => `${index + 1}. ${item.question}\n   ${item.answer}`).join("\n\n")}`] : []),
  ].join("\n\n");
}