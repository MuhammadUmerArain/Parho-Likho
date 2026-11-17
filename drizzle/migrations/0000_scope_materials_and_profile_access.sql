DROP POLICY IF EXISTS "Authenticated can browse shared materials" ON public.materials;
CREATE POLICY "Authenticated can browse verified shared materials"
ON public.materials FOR SELECT TO authenticated
USING (verification_status = 'verified');

DROP POLICY IF EXISTS "Authenticated can view profiles" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "materials read authenticated" ON storage.objects;
CREATE POLICY "materials read own or verified shared"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'materials'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.materials AS m
      WHERE m.file_path = storage.objects.name
        AND m.verification_status = 'verified'
    )
  )
);