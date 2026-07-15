
# EduPlatform MVP — Build Plan

Full MVP across every feature in the PRD, on the Lovable stack (TanStack Start + Lovable Cloud + Lovable AI Gateway). This is a large build; I'll ship it in 4 milestones so each is reviewable in the preview before I move on. You can steer or reprioritize between milestones.

## Stack mapping (PRD → Lovable)

- Frontend: TanStack Start (React 19 + Vite) — replaces "React + Vite"
- Backend: TanStack server functions on Cloudflare Workers — replaces "Node/Express"
- Database: Postgres via Lovable Cloud (Supabase) — replaces MongoDB
- Auth: Lovable Cloud Auth (email/password + Google) — replaces Firebase
- AI: Lovable AI Gateway (Gemini) for mock test gen, analysis, study plans — replaces TensorFlow/PyTorch (no in-house model training in scope)
- Storage: Lovable Cloud Storage (materials, course videos as uploaded MP4, lecture recordings)

## Roles & data model

Roles stored in `user_roles` (never on profile). Roles: `student`, `teacher`, `admin`.

Tables (all in `public` with GRANTs + RLS):
- `profiles` (id → auth.users, full_name, avatar_url, exam_target, level, bio)
- `user_roles` (user_id, role)
- `materials` (id, uploader_id, title, subject, type: past_paper|notes|guide, file_path, description, created_at)
- `courses` (id, teacher_id, title, description, subject, cover_url, published)
- `course_modules` (id, course_id, title, order)
- `course_lessons` (id, module_id, title, video_url, content, order)
- `enrollments` (student_id, course_id, progress)
- `lectures` (id, teacher_id, title, subject, scheduled_at, is_live, recording_url, meeting_url)
- `mentorships` (id, student_id, teacher_id, status: pending|active|ended, created_at)
- `mentorship_messages` (id, mentorship_id, sender_id, body, created_at)
- `mock_tests` (id, student_id, subject, topic, difficulty, questions jsonb, created_at)
- `test_attempts` (id, test_id, student_id, answers jsonb, score, analysis jsonb, submitted_at)
- `study_plans` (id, student_id, plan jsonb, generated_at)
- `calendar_events` (id, user_id, title, description, starts_at, ends_at, kind: exam|deadline|lecture|task)
- `tasks` (id, user_id, title, done, due_at)

Storage buckets: `materials` (private, RLS-signed), `course-media` (private), `avatars` (public).

## Design

Sidebar-nav app shell (shadcn `sidebar`), calm modern palette (deep indigo + soft teal accent, off-white surfaces, high-contrast text), Inter for UI + a subtle display font for headings. Semantic tokens in `src/styles.css`. Progress rings for analysis; card-grid for materials/courses.

## Milestones

### M1 — Foundations (this batch)
1. Enable Lovable Cloud.
2. Landing page at `/` (marketing + CTA) with real head metadata.
3. Auth: `/auth` (email/password + Google), profile trigger, role selection during signup (student/teacher), `_authenticated` gate.
4. Design system tokens + sidebar shell with role-aware nav.
5. Student dashboard + Teacher dashboard skeletons (real routes, mock content in analysis widgets).
6. DB schema migration for all tables above with RLS + GRANTs.

### M2 — Content & scheduling
- Study Materials: upload/browse/search/download, subject filters, my-uploads.
- Courses: teacher CRUD (course/module/lesson), student browse + enroll + player.
- Lectures: teacher schedule/list, student view, recordings.
- Calendar: month/week view driven by `calendar_events` + auto entries for lectures/deadlines.
- Task bar: sidebar-attached tasks widget + full tasks page.
- Guides: filtered view of materials.type = 'guide'.

### M3 — AI & mentorship
- AI Mock Tests: pick subject/topic/difficulty → Gemini generates MCQ+short-answer set → student takes it → AI grades and produces `analysis` (strengths, weaknesses, per-topic accuracy).
- AI Test Analysis dashboard: aggregate over attempts, per-topic mastery.
- AI Study Plan: from recent attempts + profile, generate weekly plan; write into calendar.
- Mentorship: student requests → teacher accepts → 1:1 realtime chat (Supabase realtime).
- Overall Analysis Bar in student dashboard (progress rings + trend).

### M4 — Polish
- Notifications/toasts, empty states, loading/skeletons.
- SEO metadata per route, `/llms.txt`, sitemap.
- Security scan pass, RLS re-review.
- Accessibility + mobile responsiveness sweep.

## Technical notes

- Server functions in `src/lib/*.functions.ts`; admin operations behind `requireSupabaseAuth` + role check via `has_role`.
- AI calls via `createLovableAiGatewayProvider` with `google/gemini-3-flash-preview`; structured output for tests + analysis + plan.
- File uploads through signed URLs from server fns; storage RLS by owner.
- Realtime for mentorship chat only.
- Mock test AI grading is deterministic for MCQ; short-answer graded by Gemini with rubric.

## Out of scope (per PRD)

- Offline access, third-party LMS integrations.
- Live video streaming infra — "live lecture" stores a meeting URL (Google Meet/Zoom link teacher pastes); recordings are uploaded MP4s.
- Payments.

## What I need from you

Nothing blocking — I'll start M1 as soon as you approve. If you want to name the product or pin an exam vertical (JEE/NEET/UPSC/SAT/etc.) so copy and default subjects are tailored, drop it in your approval message; otherwise I'll use generic "competitive exam prep" copy and common subjects (Math, Physics, Chemistry, Biology, English, Reasoning).
