
-- Profile columns for teacher CV
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cv_path text,
  ADD COLUMN IF NOT EXISTS cv_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS cv_note text,
  ADD COLUMN IF NOT EXISTS cv_confidence numeric,
  ADD COLUMN IF NOT EXISTS cv_submitted_at timestamptz;

-- Storage policies for teacher-cvs bucket (private)
-- Teachers can upload/update/delete their own CV under a folder named by their user id
CREATE POLICY "Teachers upload own CV"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'teacher-cvs'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.has_role(auth.uid(), 'teacher')
);

CREATE POLICY "Teachers read own CV"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'teacher-cvs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Teachers update own CV"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'teacher-cvs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Teachers delete own CV"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'teacher-cvs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Admins read all CVs"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'teacher-cvs'
  AND public.has_role(auth.uid(), 'admin')
);
