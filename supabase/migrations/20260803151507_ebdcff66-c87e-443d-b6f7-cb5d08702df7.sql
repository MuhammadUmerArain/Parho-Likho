
ALTER VIEW public.materials_shared SET (security_invoker = on);

DROP POLICY IF EXISTS "Authenticated can browse shared materials" ON public.materials;
CREATE POLICY "Authenticated can browse shared materials"
ON public.materials FOR SELECT TO authenticated USING (true);

REVOKE SELECT ON public.materials FROM authenticated;
GRANT SELECT (id, uploader_id, title, description, subject, type, file_path, file_url, created_at, verification_status, verification_note, verification_confidence)
ON public.materials TO authenticated;

GRANT SELECT ON public.materials_shared TO authenticated;
