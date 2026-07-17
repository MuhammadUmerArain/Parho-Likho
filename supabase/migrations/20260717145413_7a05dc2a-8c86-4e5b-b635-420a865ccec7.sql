
CREATE POLICY "materials read authenticated" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'materials');
CREATE POLICY "materials upload own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'materials' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "materials update own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'materials' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "materials delete own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'materials' AND auth.uid()::text = (storage.foldername(name))[1]);
