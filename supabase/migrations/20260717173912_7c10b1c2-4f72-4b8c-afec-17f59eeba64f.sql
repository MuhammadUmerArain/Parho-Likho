ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS file_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS materials_file_hash_unique ON public.materials (file_hash) WHERE file_hash IS NOT NULL;