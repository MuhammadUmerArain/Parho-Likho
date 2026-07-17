ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS exam TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS level TEXT;
CREATE INDEX IF NOT EXISTS courses_exam_idx ON public.courses (exam);
CREATE INDEX IF NOT EXISTS courses_subject_idx ON public.courses (subject);
CREATE INDEX IF NOT EXISTS courses_level_idx ON public.courses (level);