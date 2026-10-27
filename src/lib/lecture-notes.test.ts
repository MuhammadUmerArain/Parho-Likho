import { describe, expect, test } from "bun:test";
import { formatLectureNotes, lectureNotesInputSchema } from "./lecture-notes";

describe("lecture note source validation", () => {
  test("does not accept a title in place of lecture content", () => {
    expect(lectureNotesInputSchema.safeParse({ title: "Thermodynamics", transcript: "", language: "English" }).success).toBe(false);
  });
  test("accepts a video id without any pasted transcript (automatic mode)", () => {
    expect(lectureNotesInputSchema.safeParse({ title: "Newton's laws", transcript: "", videoId: "dQw4w9WgXcQ", language: "English" }).success).toBe(true);
  });
  test("rejects a manual request with neither transcript nor video id", () => {
    expect(lectureNotesInputSchema.safeParse({ title: "Newton's laws", transcript: "", language: "Roman Urdu" }).success).toBe(false);
  });
  test("accepts actual transcript text in Roman Urdu mode", () => {
    expect(lectureNotesInputSchema.safeParse({ title: "Newton's first law", transcript: "An object remains at rest or moves at constant velocity unless acted on by an external resultant force.", language: "Roman Urdu" }).success).toBe(true);
  });
  test("export includes the full lecture notes and revision answers", () => {
    const text = formatLectureNotes({ title: "Motion", summary: "Inertia resists change.", sections: [{ heading: "First law", points: ["Net force is zero."] }], keyTerms: [{ term: "Inertia", definition: "Resistance to change." }], revisionQuestions: [{ question: "What is inertia?", answer: "Resistance to changes in motion." }] });
    expect(text).toContain("Net force is zero.");
    expect(text).toContain("Resistance to changes in motion.");
  });
});