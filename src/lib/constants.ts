export const EXAMS = [
  "NED",
  "NUST",
  "GIKI",
  "UET",
  "MDCAT",
  "SAT",
  "FAST",
  "MEHRAN",
  "PIEAS",
  "IBA",
  "LUMS",
  "COMSATS",
  "AIR",
  "BAHRIA",
  "ETEA",
  "AKU",
  "QAU",
  "UOK",
  "SZABIST",
  "HABIB",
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

// Curated public exam schedule. Dates are typical windows and can be edited
// as official notifications are announced. Times default to 9:00 local.
export type PublicExam = {
  id: string;
  exam: Exam | "Other";
  title: string;
  starts_at: string; // ISO
  ends_at?: string;
  description: string;
  url?: string;
};

const yr = new Date().getFullYear();
const nextYr = yr + 1;

export const PUBLIC_EXAMS: PublicExam[] = [
  {
    id: "ned-entry",
    exam: "NED",
    title: "NED Admission Test",
    starts_at: `${yr}-08-15T09:00:00`,
    description: "NED University Karachi undergraduate entrance test — typically held in August.",
    url: "https://www.neduet.edu.pk/",
  },
  {
    id: "nust-net-1",
    exam: "NUST",
    title: "NUST NET — 1",
    starts_at: `${yr}-11-30T09:00:00`,
    description: "NUST Entry Test (NET) session 1 — usually held late November / early December.",
    url: "https://nust.edu.pk/admissions/",
  },
  {
    id: "nust-net-2",
    exam: "NUST",
    title: "NUST NET — 2",
    starts_at: `${nextYr}-04-15T09:00:00`,
    description: "NUST Entry Test (NET) session 2 — usually held in April.",
    url: "https://nust.edu.pk/admissions/",
  },
  {
    id: "nust-net-3",
    exam: "NUST",
    title: "NUST NET — 3",
    starts_at: `${nextYr}-06-30T09:00:00`,
    description: "NUST Entry Test (NET) session 3 — usually held in June/July.",
    url: "https://nust.edu.pk/admissions/",
  },
  {
    id: "giki-test",
    exam: "GIKI",
    title: "GIKI Admission Test",
    starts_at: `${yr}-07-15T09:00:00`,
    description: "GIK Institute undergraduate admission test — typically held in July.",
    url: "https://giki.edu.pk/",
  },
  {
    id: "uet-ecat",
    exam: "UET",
    title: "UET ECAT",
    starts_at: `${yr}-08-25T09:00:00`,
    description: "UET Lahore Engineering College Admission Test (ECAT) — typically held in August.",
    url: "https://www.uet.edu.pk/",
  },
  {
    id: "mdcat",
    exam: "MDCAT",
    title: "MDCAT — National MBBS/BDS Test",
    starts_at: `${yr}-09-22T09:00:00`,
    description: "Pakistan Medical & Dental Council MDCAT — usually held in September.",
    url: "https://pmc.gov.pk/",
  },
  {
    id: "sat-oct",
    exam: "SAT",
    title: "SAT — October",
    starts_at: `${yr}-10-04T09:00:00`,
    description: "College Board SAT (Digital) — October administration.",
    url: "https://satsuite.collegeboard.org/sat",
  },
  {
    id: "sat-dec",
    exam: "SAT",
    title: "SAT — December",
    starts_at: `${yr}-12-06T09:00:00`,
    description: "College Board SAT (Digital) — December administration.",
    url: "https://satsuite.collegeboard.org/sat",
  },
  {
    id: "sat-mar",
    exam: "SAT",
    title: "SAT — March",
    starts_at: `${nextYr}-03-14T09:00:00`,
    description: "College Board SAT (Digital) — March administration.",
    url: "https://satsuite.collegeboard.org/sat",
  },
  {
    id: "sat-may",
    exam: "SAT",
    title: "SAT — May",
    starts_at: `${nextYr}-05-02T09:00:00`,
    description: "College Board SAT (Digital) — May administration.",
    url: "https://satsuite.collegeboard.org/sat",
  },
  {
    id: "fast-nu",
    exam: "FAST",
    title: "FAST NU Entry Test",
    starts_at: `${yr}-06-28T09:00:00`,
    description: "FAST-NU Base Admission Test (NU-BAT) — typically held in June/July.",
    url: "https://www.nu.edu.pk/",
  },
  {
    id: "mehran-mat",
    exam: "MEHRAN",
    title: "Mehran UET Admission Test",
    starts_at: `${yr}-09-08T09:00:00`,
    description: "Mehran University of Engineering & Technology entrance test — typically held in September.",
    url: "https://admission.muet.edu.pk/",
  },
];

