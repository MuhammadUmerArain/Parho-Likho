-- Add ownership confirmation columns to copyright-carrying tables
ALTER TABLE public.materials
  ADD COLUMN ownership_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN ownership_confirmed_at timestamptz,
  ADD COLUMN ownership_confirmation_text text;

ALTER TABLE public.lectures
  ADD COLUMN ownership_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN ownership_confirmed_at timestamptz,
  ADD COLUMN ownership_confirmation_text text;

ALTER TABLE public.courses
  ADD COLUMN ownership_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN ownership_confirmed_at timestamptz,
  ADD COLUMN ownership_confirmation_text text;

-- Enforce: new rows must be created with ownership_confirmed = true
-- (existing rows retain false so we can distinguish historical uploads)

-- MATERIALS: replace insert policy (or add one) to require confirmation
DROP POLICY IF EXISTS "Users can upload materials" ON public.materials;
DROP POLICY IF EXISTS "Users can insert materials" ON public.materials;
DROP POLICY IF EXISTS "Authenticated can insert materials" ON public.materials;
CREATE POLICY "Users can insert materials with ownership confirmation"
  ON public.materials FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = uploader_id
    AND ownership_confirmed = true
    AND ownership_confirmed_at IS NOT NULL
    AND ownership_confirmation_text IS NOT NULL
    AND length(ownership_confirmation_text) > 20
  );

-- LECTURES: recreate insert policy with ownership requirement
DROP POLICY IF EXISTS "Teachers create lectures" ON public.lectures;
CREATE POLICY "Teachers create lectures with ownership confirmation"
  ON public.lectures FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = teacher_id
    AND has_role(auth.uid(), 'teacher'::app_role)
    AND ownership_confirmed = true
    AND ownership_confirmed_at IS NOT NULL
    AND ownership_confirmation_text IS NOT NULL
    AND length(ownership_confirmation_text) > 20
  );

-- COURSES: recreate insert policy with ownership requirement
DROP POLICY IF EXISTS "Teachers create courses" ON public.courses;
DROP POLICY IF EXISTS "Teachers can create courses" ON public.courses;
DROP POLICY IF EXISTS "Teachers insert courses" ON public.courses;
CREATE POLICY "Teachers create courses with ownership confirmation"
  ON public.courses FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = teacher_id
    AND has_role(auth.uid(), 'teacher'::app_role)
    AND ownership_confirmed = true
    AND ownership_confirmed_at IS NOT NULL
    AND ownership_confirmation_text IS NOT NULL
    AND length(ownership_confirmation_text) > 20
  );