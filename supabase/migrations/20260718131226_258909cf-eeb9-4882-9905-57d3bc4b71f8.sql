
ALTER TABLE public.user_reports
  ALTER COLUMN reported_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS evidence_urls text[] NOT NULL DEFAULT '{}';

-- Storage policies for report-evidence bucket (private).
-- Path convention: <auth.uid()>/<filename>
CREATE POLICY "reporters upload own evidence"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'report-evidence'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "reporters read own evidence"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'report-evidence'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "reporters delete own evidence"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'report-evidence'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
