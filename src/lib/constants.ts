export const EXAMS = [
  "NED",
  "NUST",
  "GIKI",
  "UET",
  "MDCAT",
  "SAT",
  "FAST",
  "MEHRAN",
] as const;

export const SUBJECTS = [
  "Maths",
  "English",
  "Computer",
  "Biology",
  "Physics",
  "Chemistry",
  "Reasoning",
] as const;

export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export type Exam = (typeof EXAMS)[number];
export type Subject = (typeof SUBJECTS)[number];
export type Level = (typeof LEVELS)[number];

