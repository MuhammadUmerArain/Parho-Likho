# Bulletproof Terms of Service & Privacy Policy

## Scope

Rewrite the Terms & Privacy content shown in the sign-up dialog in `src/routes/auth.tsx` (the `<ScrollArea>` block inside the `<Dialog>`). No schema, backend, or auth-flow changes — only the legal copy plus a couple of small UX touches around it.

Note: This produces strong, standard protective language, but it is not a substitute for a lawyer. Enforceability depends on how the app is actually operated. Company name and legal contact email are left as placeholders you can fill in later.

## What the new document will include

Governing law: **Pakistan** (courts of Lahore, with binding arbitration under the Arbitration Act, 1940 as an alternative).

Sections (concise but comprehensive):

1. **Acceptance & eligibility** — 13+ (students), 18+ (teachers), authority to bind, one account per person, accurate info.
2. **Nature of the service** — Parho Likho is a platform that connects students and teachers; we are **not** a school, tutoring agency, examination body, or employer of teachers. Mentors/teachers are independent users, not our staff or agents.
3. **User content & license** — you keep ownership; you grant Parho Likho a worldwide, royalty-free, sublicensable license to host, display, distribute, and create derivative works of your content solely to operate and promote the service; you warrant you have the rights to everything you upload.
4. **Prohibited conduct** — harassment, hate speech, profanity (English/Roman Urdu), sexual content involving minors, doxxing, cheating/exam-leaks, copyright infringement, malware, scraping, reverse engineering, impersonation, off-platform payment solicitation, spam.
5. **AI features disclaimer** — mock tests, analysis, and study plans are AI-generated, provided "as is", may be inaccurate or biased, and are **not** professional/academic/medical/legal advice; users must independently verify.
6. **Mentorship disclaimer** — Parho Likho does not vet, endorse, employ, or supervise mentors; interactions are between users at their own risk; no guarantee of exam outcomes, grades, admissions, or income.
7. **Third-party links & content** — no responsibility for external sites (Zoom, YouTube, Google Drive, etc.).
8. **DMCA / copyright takedown** — how to report, counter-notice, repeat-infringer termination.
9. **Disclaimers** — service provided "AS IS" and "AS AVAILABLE"; **all** warranties (merchantability, fitness, non-infringement, accuracy, uptime, security, data loss) disclaimed to the maximum extent permitted by law.
10. **Limitation of liability** — no indirect/incidental/consequential/special/punitive damages; aggregate cap = the greater of (a) fees you paid us in the 12 months prior or (b) PKR 1,000; carve-outs only where law forbids waiver.
11. **Indemnification** — user indemnifies Parho Likho, its owners, officers, employees, and affiliates against all claims arising from their content, conduct, or breach of these terms.
12. **Assumption of risk** — user acknowledges risks of online interactions, exam prep outcomes, and reliance on AI output.
13. **Account suspension/termination** — at our sole discretion, with or without notice, no liability for termination; user can delete anytime.
14. **Privacy summary** — data we store (profile, uploads, chat, activity, device metadata), purposes (operate/improve/moderate), lawful bases, retention (until deletion request + 30 days for backups), no sale of personal data, disclosure only to processors/legal authorities, cross-border transfer consent, user rights (access, correction, deletion via in-app Delete Account), cookies/analytics notice.
15. **Children's data** — under-13 not allowed; parental-consent language.
16. **Security** — reasonable measures, but no guarantee; user is responsible for account credentials.
17. **Modifications** — we may change terms anytime; continued use = acceptance; material changes surfaced in-app.
18. **Governing law & dispute resolution** — laws of the **Islamic Republic of Pakistan**; exclusive jurisdiction courts of **Lahore**; parties agree to attempt binding arbitration (single arbitrator, Lahore, English) before litigation; **class-action waiver**; **jury-trial waiver** where applicable.
19. **Force majeure** — no liability for events beyond reasonable control (outages, strikes, government action, cyberattack, natural disaster, war).
20. **Severability, entire agreement, no waiver, assignment** — standard boilerplate.
21. **Contact** — legal notices to a placeholder email (`legal@parholikho.app` — to replace later).

## UX touches in the dialog

- Rename dialog title to **"Terms of Service, Privacy Policy & User Agreement"**.
- Increase the `ScrollArea` height (`h-[45vh]` → `h-[60vh]`) so the longer copy is readable.
- Keep the single "I have read and agree…" checkbox but expand its label to also cover: *"…and I confirm I am at least 13 years old (18+ if signing up as a teacher), and I accept the disclaimers, limitation of liability, indemnification, class-action waiver, and Pakistan governing-law/arbitration clauses."*
- Add a small last-updated date line at the top of the scroll area (today's date, hardcoded string).
- No new routes, no DB, no additional acceptance record beyond the existing `terms_accepted_at` metadata (already saved on sign-up).

## Files to edit

- `src/routes/auth.tsx` — replace the copy inside the `<ScrollArea>`, update the dialog title, checkbox label, and scroll-area height.

## Out of scope

- Standalone `/terms` and `/privacy` public routes (can be added later if you want shareable URLs).
- Re-consent flow for existing users (they've already accepted the prior version).
- Legal review by a Pakistani attorney — recommended before launch.
