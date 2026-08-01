## What I checked

- The database still has `mentorships`, `mentorship_messages`, `mentorship_message_reactions`, `user_blocks`, `user_reports`, a `teacher` value in the role enum, teacher-only profile columns (`cnic`, `cnic_dob`, `cv_*`), the `lecture_audit_log` table, and the `teacher-cvs` / `mentorship-attachments` storage buckets — none of which the student-only app uses today.
- Attempts are saved in `test_attempts` (answers + score + analysis), but no screen reopens a finished attempt question-by-question.
- `public/` contains only `favicon.png` — there is no web manifest or app icons, so the app can't be added to a phone home screen.
- There is no notifications or reminders table, and nothing surfaces due tasks or upcoming exams outside their own pages.

## 1. Clean up dead backend data

- Migration to drop, in dependency order: `mentorship_message_reactions`, `mentorship_messages`, `mentorships`, `user_blocks`, `user_reports`, `lecture_audit_log`, and the `block_messages_when_blocked` and `get_my_teacher_details` functions.
- Drop teacher-only profile columns (`cnic`, `cnic_dob`, `cv_path`, `cv_status`, `cv_note`, `cv_confidence`, `cv_submitted_at`) and remove `teacher` from the role enum (rebuild the enum as `student | admin`, updating `handle_new_user` and `has_role`).
- Decide on `lectures`: the lectures page is now an AI recommendation feed, so if nothing reads the table it goes too, along with the `teacher-cvs` and `mentorship-attachments` buckets.
- Then remove the matching frontend leftovers: `report-dialog.tsx`, mentorship cleanup inside `account.functions.ts`, and any dead references.

Note: this permanently deletes any old mentorship messages and reports. Say the word if you'd rather keep them archived.

## 2. Past attempt review

- New route `/mock-tests/$attemptId` under the app shell.
- A protected server function loads the attempt plus its parent test, and the page renders every question in the same book-style, KaTeX-rendered layout as the live test, marking your answer vs the correct one and showing the explanation.
- Wrong answers are visually flagged, with a per-topic summary at the top and a link into the recommended lectures for weak topics.
- Add an "Attempts" list (date, subject, score) on the Mock Tests page and on Analysis, each row linking into the review.

## 3. Installable mobile app

- Add `public/manifest.webmanifest` with the Parho Likho name, theme/background colours from the current palette, `display: standalone`, and 192 / 512 icons generated from the logo mark (plus an Apple touch icon).
- Link the manifest, theme-color and apple-touch-icon from the root route head.
- Manifest-only — no service worker, no offline caching (installability is what you asked for; offline was explicitly out of scope in the PRD).

## 4. Notifications & reminders

- New `notifications` table (user_id, title, body, kind, link, read_at, created_at) with owner-only access rules and the standard grants.
- A bell in the app header with an unread count, plus a dropdown listing recent items that navigate to the relevant page.
- Generators: task due today/overdue, exam dates within 7 days from the calendar, and a nudge when a study plan day is untouched — computed on load via a server function so no cron job is needed initially.
- Mark-as-read on click and a "mark all read" action.

## Technical notes

- All schema changes go through migrations; the enum change needs `profiles`/`user_roles` handled in the same migration.
- New reads use `createServerFn` with `requireSupabaseAuth`, loaded via TanStack Query, matching the existing pattern in `src/lib/*.functions.ts`.
- Suggested order: 1 (cleanup) → 2 (review) → 4 (notifications) → 3 (manifest), so schema churn lands before new UI.
