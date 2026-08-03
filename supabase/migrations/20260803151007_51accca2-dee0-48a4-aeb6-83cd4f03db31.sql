DROP POLICY IF EXISTS "Authenticated can view materials" ON public.materials;

CREATE POLICY "Uploaders can view their own materials"
  ON public.materials FOR SELECT
  TO authenticated
  USING (auth.uid() = uploader_id);

CREATE OR REPLACE VIEW public.materials_shared AS
  SELECT
    id,
    uploader_id,
    title,
    description,
    subject,
    type,
    file_path,
    file_url,
    verification_status,
    verification_note,
    verification_confidence,
    created_at
  FROM public.materials;

ALTER VIEW public.materials_shared SET (security_invoker = off);

REVOKE ALL ON public.materials_shared FROM PUBLIC, anon;
GRANT SELECT ON public.materials_shared TO authenticated;
GRANT ALL ON public.materials_shared TO service_role;

CREATE OR REPLACE FUNCTION public.find_material_by_hash(_hash text)
RETURNS TABLE(id uuid, title text, is_mine boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id, m.title, m.uploader_id = auth.uid()
  FROM public.materials m
  WHERE m.file_hash = _hash
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.find_material_by_hash(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_material_by_hash(text) TO authenticated;