
ALTER TABLE public.mentorship_messages
  ADD COLUMN IF NOT EXISTS attachment_path text,
  ADD COLUMN IF NOT EXISTS attachment_name text,
  ADD COLUMN IF NOT EXISTS attachment_type text,
  ADD COLUMN IF NOT EXISTS attachment_size bigint;

-- Storage policies: path convention is {mentorship_id}/{filename}
CREATE POLICY "Participants can read mentorship attachments"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'mentorship-attachments'
  AND EXISTS (
    SELECT 1 FROM public.mentorships m
    WHERE m.id::text = split_part(name, '/', 1)
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
);

CREATE POLICY "Participants can upload mentorship attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'mentorship-attachments'
  AND owner = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.mentorships m
    WHERE m.id::text = split_part(name, '/', 1)
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
);

CREATE POLICY "Uploaders can delete their mentorship attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'mentorship-attachments'
  AND owner = auth.uid()
);
