ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cnic text,
  ADD COLUMN IF NOT EXISTS cnic_dob date;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_cnic_unique
  ON public.profiles (cnic) WHERE cnic IS NOT NULL;