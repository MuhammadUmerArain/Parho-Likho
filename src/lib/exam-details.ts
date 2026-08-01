import { PUBLIC_EXAMS, type Exam } from "@/lib/constants";

export type SyllabusLink = { label: string; url: string };
export type Deadline = { label: string; window: string };

export type ExamDetail = {
  slug: string;
  exam: Exam;
  name: string;
  authority: string;
  city: string;
  summary: string;
  pattern: string;
  eligibility: string[];
  subjects: string[];
  syllabus: SyllabusLink[];
  deadlines: Deadline[];
  officialUrl: string;
};

/**
 * Indicative public information for Pakistani university entry tests.
 * Windows are typical; always confirm on the official admission page.
 */
export const EXAM_DETAILS: ExamDetail[] = [
  {
    slug: "ned",
    exam: "NED",
    name: "NED Admission Test",
    authority: "NED University of Engineering & Technology",
    city: "Karachi",
    summary:
      "Entrance test for undergraduate engineering, computing and architecture programs at NED University.",
    pattern: "MCQ-based paper covering Maths, Physics, Chemistry/Computer and English.",
    eligibility: [
      "Intermediate (Pre-Engineering / Pre-Medical with Maths / ICS) or equivalent",
      "Minimum 60% marks in HSSC or equivalent (A-Levels via IBCC equivalence)",
      "Domicile requirements apply for Sindh reserved seats",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English"],
    syllabus: [
      { label: "NED admissions & test syllabus", url: "https://admissions.neduet.edu.pk/" },
      { label: "Sindh Board HSSC scheme of studies", url: "https://www.bsek.edu.pk/" },
    ],
    deadlines: [
      { label: "Online application opens", window: "Late June" },
      { label: "Application deadline", window: "Late July" },
      { label: "Admission test", window: "Mid August" },
      { label: "Merit lists", window: "Late August – September" },
    ],
    officialUrl: "https://www.neduet.edu.pk/",
  },
  {
    slug: "nust",
    exam: "NUST",
    name: "NUST Entry Test (NET)",
    authority: "National University of Sciences & Technology",
    city: "Islamabad",
    summary:
      "Computer-based NET held in multiple series; best score across attempts is considered for merit.",
    pattern: "Computer-based MCQs; engineering NET covers Maths, Physics, Chemistry/Computer, English & Intelligence.",
    eligibility: [
      "At least 60% marks in HSSC / equivalent (program dependent)",
      "Candidates awaiting HSSC results may appear on provisional basis",
      "SAT scores accepted for a limited quota in some programs",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English", "Reasoning"],
    syllabus: [
      { label: "NUST NET syllabus & pattern", url: "https://nust.edu.pk/admissions/undergraduates/" },
      { label: "NUST admissions portal", url: "https://ugadmissions.nust.edu.pk/" },
    ],
    deadlines: [
      { label: "NET-1 registration", window: "October – November" },
      { label: "NET-2 registration", window: "February – March" },
      { label: "NET-3 registration", window: "May – June" },
      { label: "Final merit list", window: "July – August" },
    ],
    officialUrl: "https://nust.edu.pk/admissions/",
  },
  {
    slug: "giki",
    exam: "GIKI",
    name: "GIKI Admission Test",
    authority: "Ghulam Ishaq Khan Institute",
    city: "Topi, Swabi",
    summary: "Single annual admission test for GIKI's undergraduate engineering and computing degrees.",
    pattern: "MCQ test in Maths, Physics, Chemistry/Computer and English, held at multiple centres.",
    eligibility: [
      "Minimum 60% in HSSC (Pre-Engineering / ICS) or equivalent",
      "A-Level candidates need IBCC equivalence before joining",
      "Age and result-awaiting rules per current prospectus",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English"],
    syllabus: [
      { label: "GIKI admission test syllabus", url: "https://giki.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "Applications open", window: "April" },
      { label: "Application deadline", window: "Late June" },
      { label: "Admission test", window: "Mid July" },
      { label: "Offer letters", window: "August" },
    ],
    officialUrl: "https://giki.edu.pk/",
  },
  {
    slug: "uet",
    exam: "UET",
    name: "UET ECAT",
    authority: "University of Engineering & Technology, Lahore",
    city: "Lahore",
    summary: "Engineering College Admission Test used for admission to Punjab's public engineering universities.",
    pattern: "MCQs in Maths, Physics, Chemistry/Computer and English; negative marking applies.",
    eligibility: [
      "HSSC Pre-Engineering / ICS (Physics, Maths) with at least 60% marks",
      "Punjab domicile for most open-merit seats",
      "Equivalence certificate required for A-Level / foreign qualifications",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English"],
    syllabus: [
      { label: "ECAT syllabus & past pattern", url: "https://www.uet.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "ECAT registration", window: "July" },
      { label: "Test date", window: "Late August" },
      { label: "University application", window: "September" },
      { label: "Merit lists", window: "September – October" },
    ],
    officialUrl: "https://www.uet.edu.pk/",
  },
  {
    slug: "mdcat",
    exam: "MDCAT",
    name: "MDCAT — National MBBS/BDS Test",
    authority: "Pakistan Medical & Dental Council",
    city: "Nationwide",
    summary: "Mandatory national test for admission to MBBS and BDS programs in Pakistan.",
    pattern: "MCQs across Biology, Chemistry, Physics, English and Logical Reasoning.",
    eligibility: [
      "HSSC Pre-Medical or equivalent with minimum 65% marks",
      "Equivalence certificate required for A-Level and foreign qualifications",
      "Provincial domicile determines the admitting merit list",
    ],
    subjects: ["Biology", "Chemistry", "Physics", "English", "Reasoning"],
    syllabus: [
      { label: "PMDC MDCAT syllabus", url: "https://pmc.gov.pk/MDCAT" },
    ],
    deadlines: [
      { label: "Registration opens", window: "July" },
      { label: "Registration deadline", window: "Late August" },
      { label: "Test date", window: "Third week of September" },
      { label: "Provincial admissions", window: "October – December" },
    ],
    officialUrl: "https://pmc.gov.pk/",
  },
  {
    slug: "sat",
    exam: "SAT",
    name: "Digital SAT",
    authority: "College Board",
    city: "Test centres nationwide",
    summary: "International admission test accepted by many Pakistani universities as an entry-test substitute.",
    pattern: "Adaptive digital test: Reading & Writing plus Maths modules, scored out of 1600.",
    eligibility: [
      "Open to all school students; no minimum grade requirement",
      "Valid passport or CNIC/B-Form required for registration",
      "Universities set their own qualifying score (commonly 1100–1300+)",
    ],
    subjects: ["English", "Maths", "Reasoning"],
    syllabus: [
      { label: "Digital SAT format & content", url: "https://satsuite.collegeboard.org/sat/whats-on-the-test" },
      { label: "Free practice on Khan Academy", url: "https://www.khanacademy.org/digital-sat" },
    ],
    deadlines: [
      { label: "Registration", window: "About 4 weeks before each test date" },
      { label: "Late registration", window: "About 2 weeks before test date" },
      { label: "Score release", window: "Within 2 weeks of the test" },
    ],
    officialUrl: "https://satsuite.collegeboard.org/sat",
  },
  {
    slug: "fast",
    exam: "FAST",
    name: "FAST NU-BAT",
    authority: "FAST National University",
    city: "Multiple campuses",
    summary: "Base Admission Test for FAST-NU computing, engineering and business programs.",
    pattern: "MCQ test with program-specific sections in Maths, IQ, English and Science.",
    eligibility: [
      "At least 60% marks in HSSC / equivalent",
      "Program-specific subject requirements (Maths for computing & engineering)",
      "Result-awaiting candidates may apply provisionally",
    ],
    subjects: ["Maths", "English", "Computer", "Physics", "Reasoning"],
    syllabus: [
      { label: "NU-BAT syllabus & sample papers", url: "https://www.nu.edu.pk/Admissions/Admission" },
    ],
    deadlines: [
      { label: "Applications open", window: "April – May" },
      { label: "Application deadline", window: "Mid June" },
      { label: "NU-BAT test", window: "Late June / July" },
      { label: "Merit lists", window: "July – August" },
    ],
    officialUrl: "https://www.nu.edu.pk/",
  },
  {
    slug: "mehran",
    exam: "MEHRAN",
    name: "Mehran UET Admission Test",
    authority: "Mehran University of Engineering & Technology",
    city: "Jamshoro",
    summary: "Entrance test for engineering programs at Mehran UET, Jamshoro.",
    pattern: "MCQ paper covering Maths, Physics, Chemistry/Computer and English.",
    eligibility: [
      "HSSC Pre-Engineering / equivalent with the minimum percentage set each year",
      "Sindh domicile for reserved district quota seats",
      "IBCC equivalence for A-Level candidates",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "English"],
    syllabus: [
      { label: "MUET admission information", url: "https://admission.muet.edu.pk/" },
    ],
    deadlines: [
      { label: "Applications open", window: "July" },
      { label: "Application deadline", window: "Late August" },
      { label: "Admission test", window: "Early September" },
      { label: "Merit lists", window: "September – October" },
    ],
    officialUrl: "https://admission.muet.edu.pk/",
  },
  {
    slug: "pieas",
    exam: "PIEAS",
    name: "PIEAS Admission Test",
    authority: "Pakistan Institute of Engineering & Applied Sciences",
    city: "Islamabad",
    summary: "Highly competitive test for PIEAS engineering, physics and computer science programs.",
    pattern: "MCQs in Maths, Physics, Chemistry and English with strong emphasis on conceptual depth.",
    eligibility: [
      "HSSC Pre-Engineering / equivalent with at least 60% marks",
      "Pakistani nationals; equivalence needed for foreign qualifications",
      "Medical fitness required at admission stage",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "English"],
    syllabus: [
      { label: "PIEAS admission test syllabus", url: "https://www.pieas.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "Applications open", window: "May" },
      { label: "Application deadline", window: "Late July" },
      { label: "Admission test", window: "August" },
      { label: "Interviews & merit list", window: "August – September" },
    ],
    officialUrl: "https://www.pieas.edu.pk/",
  },
  {
    slug: "iba",
    exam: "IBA",
    name: "IBA Karachi Aptitude Test",
    authority: "Institute of Business Administration",
    city: "Karachi",
    summary: "Aptitude test for IBA's BBA, BS Accounting & Finance, Computer Science and Social Sciences programs.",
    pattern: "English, Maths and (for computing) advanced Maths sections, followed by an interview.",
    eligibility: [
      "Minimum 60% in HSSC or equivalent, or accepted SAT score",
      "Maths at Intermediate level required for BS Computer Science / Accounting & Finance",
      "Need-based financial aid applications run in parallel",
    ],
    subjects: ["English", "Maths", "Reasoning"],
    syllabus: [
      { label: "IBA aptitude test guide", url: "https://admissions.iba.edu.pk/" },
    ],
    deadlines: [
      { label: "Applications open", window: "April" },
      { label: "Application deadline", window: "Late June" },
      { label: "Aptitude test", window: "Early July" },
      { label: "Interviews & offers", window: "July – August" },
    ],
    officialUrl: "https://www.iba.edu.pk/",
  },
  {
    slug: "lums",
    exam: "LUMS",
    name: "LUMS LCAT / SSE Subject Test",
    authority: "Lahore University of Management Sciences",
    city: "Lahore",
    summary: "LUMS Common Admission Test; SAT scores are also accepted in place of LCAT for most programs.",
    pattern: "Sections in English, Maths and analytical reasoning; SSE applicants take a science subject test.",
    eligibility: [
      "Completed or awaiting HSSC / A-Levels / IB",
      "Maths at HSSC level for SSE and Economics programs",
      "SAT accepted as an alternative to LCAT",
    ],
    subjects: ["English", "Maths", "Physics", "Chemistry", "Reasoning"],
    syllabus: [
      { label: "LUMS admission tests overview", url: "https://lums.edu.pk/admissions/undergraduate" },
    ],
    deadlines: [
      { label: "Applications open", window: "October" },
      { label: "Application deadline", window: "Late January" },
      { label: "LCAT / SSE test", window: "February" },
      { label: "Admission decisions", window: "April – May" },
    ],
    officialUrl: "https://lums.edu.pk/admissions",
  },
  {
    slug: "comsats",
    exam: "COMSATS",
    name: "COMSATS Entry Test",
    authority: "COMSATS University Islamabad",
    city: "Islamabad & campuses",
    summary: "Campus-wide entry test for COMSATS engineering, computing, business and science programs.",
    pattern: "MCQ test with Maths/Science, English and analytical sections; NTS score accepted in some cycles.",
    eligibility: [
      "At least 50–60% in HSSC depending on the program",
      "Program-relevant subject combination at Intermediate",
      "Equivalence certificate for A-Level students",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English"],
    syllabus: [
      { label: "COMSATS admissions & test details", url: "https://admissions.comsats.edu.pk/" },
    ],
    deadlines: [
      { label: "Applications open", window: "June" },
      { label: "Application deadline", window: "Late July" },
      { label: "Entry test", window: "Early August" },
      { label: "Merit lists", window: "August – September" },
    ],
    officialUrl: "https://www.comsats.edu.pk/",
  },
  {
    slug: "air",
    exam: "AIR",
    name: "Air University Entry Test",
    authority: "Air University",
    city: "Islamabad",
    summary: "Entry test for Air University engineering, computing, business and aviation programs.",
    pattern: "MCQ test in Maths, Physics/Computer and English, plus interview for selected programs.",
    eligibility: [
      "Minimum 60% marks in HSSC or equivalent",
      "Pre-Engineering / ICS background for engineering and computing",
      "NAT / SAT considered for some programs",
    ],
    subjects: ["Maths", "Physics", "Computer", "English"],
    syllabus: [
      { label: "Air University admissions", url: "https://www.au.edu.pk/Pages/Admissions/Admissions.aspx" },
    ],
    deadlines: [
      { label: "Applications open", window: "June" },
      { label: "Application deadline", window: "Mid August" },
      { label: "Entry test", window: "Late August" },
      { label: "Merit lists", window: "September" },
    ],
    officialUrl: "https://www.au.edu.pk/",
  },
  {
    slug: "bahria",
    exam: "BAHRIA",
    name: "Bahria University Entry Test",
    authority: "Bahria University",
    city: "Islamabad / Karachi / Lahore",
    summary: "Undergraduate admission test across Bahria University's engineering, computing, business and health programs.",
    pattern: "MCQ test with English, Maths and subject sections; interview for selected disciplines.",
    eligibility: [
      "At least 50–60% marks in HSSC depending on the program",
      "Relevant Intermediate subject combination",
      "Separate merit lists for civilian and armed-forces quotas",
    ],
    subjects: ["Maths", "English", "Physics", "Computer"],
    syllabus: [
      { label: "Bahria University admissions", url: "https://www.bahria.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "Applications open", window: "June" },
      { label: "Application deadline", window: "Mid August" },
      { label: "Entry test", window: "Late August" },
      { label: "Merit lists", window: "September" },
    ],
    officialUrl: "https://www.bahria.edu.pk/",
  },
  {
    slug: "etea",
    exam: "ETEA",
    name: "ETEA Engineering Test (KP)",
    authority: "Educational Testing & Evaluation Agency",
    city: "Khyber Pakhtunkhwa",
    summary: "Provincial entrance test for engineering admissions in KP public universities.",
    pattern: "MCQ paper in Maths, Physics, Chemistry/Computer and English with negative marking.",
    eligibility: [
      "HSSC Pre-Engineering / ICS with minimum 60% marks",
      "KP domicile for provincial merit seats",
      "IBCC equivalence for A-Level candidates",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Computer", "English"],
    syllabus: [
      { label: "ETEA test syllabus", url: "https://etea.edu.pk/" },
    ],
    deadlines: [
      { label: "Registration opens", window: "June" },
      { label: "Registration deadline", window: "Late July" },
      { label: "Test date", window: "August" },
      { label: "University merit lists", window: "September" },
    ],
    officialUrl: "https://etea.edu.pk/",
  },
  {
    slug: "aku",
    exam: "AKU",
    name: "AKU MBBS Admission Test",
    authority: "Aga Khan University",
    city: "Karachi",
    summary: "Admission test for AKU's MBBS program, followed by interviews and situational judgement assessment.",
    pattern: "Science reasoning, Maths and English sections; shortlisted candidates attend interviews.",
    eligibility: [
      "HSSC Pre-Medical / A-Levels with strong science grades",
      "Valid MDCAT result required for Pakistani applicants",
      "Financial-assistance applications submitted alongside admission form",
    ],
    subjects: ["Biology", "Chemistry", "Physics", "English", "Reasoning"],
    syllabus: [
      { label: "AKU MBBS admissions", url: "https://www.aku.edu/admissions/Pages/home.aspx" },
    ],
    deadlines: [
      { label: "Applications open", window: "October" },
      { label: "Application deadline", window: "December" },
      { label: "Admission test", window: "January" },
      { label: "Interviews & offers", window: "March – May" },
    ],
    officialUrl: "https://www.aku.edu/",
  },
  {
    slug: "qau",
    exam: "QAU",
    name: "Quaid-i-Azam University Entry Test",
    authority: "Quaid-i-Azam University",
    city: "Islamabad",
    summary: "Departmental entry test for QAU's BS programs in natural and social sciences.",
    pattern: "Subject-specific MCQ test combined with HSSC marks for merit calculation.",
    eligibility: [
      "HSSC or equivalent with at least 45–60% depending on department",
      "Relevant subject background for science programs",
      "Provincial and regional quota seats available",
    ],
    subjects: ["Maths", "Physics", "Chemistry", "Biology", "English"],
    syllabus: [
      { label: "QAU admissions", url: "https://qau.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "Applications open", window: "July" },
      { label: "Application deadline", window: "Late August" },
      { label: "Entry test", window: "September" },
      { label: "Merit lists", window: "September – October" },
    ],
    officialUrl: "https://qau.edu.pk/",
  },
  {
    slug: "uok",
    exam: "UOK",
    name: "University of Karachi Admission Test",
    authority: "University of Karachi",
    city: "Karachi",
    summary: "Admission test for undergraduate programs at the University of Karachi and affiliated departments.",
    pattern: "MCQ test with subject and general-knowledge sections; merit combines test and HSSC marks.",
    eligibility: [
      "HSSC or equivalent in the relevant group",
      "Karachi / Sindh domicile for most seats",
      "Separate morning and evening program merit lists",
    ],
    subjects: ["English", "Maths", "Biology", "Chemistry", "Computer"],
    syllabus: [
      { label: "University of Karachi admissions", url: "https://uok.edu.pk/admission/" },
    ],
    deadlines: [
      { label: "Applications open", window: "July" },
      { label: "Application deadline", window: "August" },
      { label: "Admission test", window: "Early September" },
      { label: "Merit lists", window: "September – October" },
    ],
    officialUrl: "https://uok.edu.pk/",
  },
  {
    slug: "szabist",
    exam: "SZABIST",
    name: "SZABIST Admission Test",
    authority: "Shaheed Zulfikar Ali Bhutto Institute of Science & Technology",
    city: "Karachi / Islamabad / Larkana / Hyderabad",
    summary: "Multi-session admission test for SZABIST computing, business, media and social science degrees.",
    pattern: "English, Maths and analytical reasoning MCQs, followed by an interview.",
    eligibility: [
      "Minimum 50–60% in HSSC or equivalent depending on program",
      "Maths requirement for computing and business programs",
      "SAT scores accepted in place of the test for some applicants",
    ],
    subjects: ["English", "Maths", "Computer", "Reasoning"],
    syllabus: [
      { label: "SZABIST admissions", url: "https://www.szabist.edu.pk/admissions/" },
    ],
    deadlines: [
      { label: "Session 1 applications", window: "May – July" },
      { label: "Session 1 test", window: "July" },
      { label: "Late session test", window: "August – September" },
      { label: "Classes begin", window: "September" },
    ],
    officialUrl: "https://www.szabist.edu.pk/",
  },
  {
    slug: "habib",
    exam: "HABIB",
    name: "Habib University Admission Assessment",
    authority: "Habib University",
    city: "Karachi",
    summary: "Holistic admission process combining a written assessment, essays and interviews.",
    pattern: "Quantitative and verbal assessment plus written responses; SAT accepted as an alternative.",
    eligibility: [
      "Completed or awaiting HSSC / A-Levels / IB",
      "Maths background required for engineering and computer science",
      "Strong need-blind financial aid program available",
    ],
    subjects: ["English", "Maths", "Physics", "Reasoning"],
    syllabus: [
      { label: "Habib University admissions", url: "https://habib.edu.pk/admission/" },
    ],
    deadlines: [
      { label: "Early applications", window: "November – December" },
      { label: "Regular deadline", window: "Late January" },
      { label: "Assessment & interviews", window: "February – March" },
      { label: "Admission decisions", window: "April" },
    ],
    officialUrl: "https://habib.edu.pk/",
  },
];

export function getExamDetail(slug: string): ExamDetail | undefined {
  return EXAM_DETAILS.find((e) => e.slug === slug.toLowerCase());
}

/** Upcoming public test dates for a given exam code, sorted by date. */
export function getExamDates(exam: string) {
  return PUBLIC_EXAMS.filter((p) => p.exam === exam).sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );
}
