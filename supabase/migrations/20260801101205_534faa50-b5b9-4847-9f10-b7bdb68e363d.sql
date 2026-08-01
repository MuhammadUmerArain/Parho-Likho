-- 1. Drop dead tables (dependency order)
DROP TABLE IF EXISTS public.mentorship_message_reactions CASCADE;
DROP TABLE IF EXISTS public.mentorship_messages CASCADE;
DROP TABLE IF EXISTS public.user_reports CASCADE;
DROP TABLE IF EXISTS public.mentorships CASCADE;
DROP TABLE IF EXISTS public.user_blocks CASCADE;
DROP TABLE IF EXISTS public.lecture_audit_log CASCADE;
DROP TABLE IF EXISTS public.lectures CASCADE;

-- 2. Drop dead functions
DROP FUNCTION IF EXISTS public.block_messages_when_blocked() CASCADE;
DROP FUNCTION IF EXISTS public.get_my_teacher_details() CASCADE;

-- 3. Drop storage policies + buckets for removed features
DROP POLICY IF EXISTS "Teachers upload own CV" ON storage.objects;
DROP POLICY IF EXISTS "Teachers read own CV" ON storage.objects;
DROP POLICY IF EXISTS "Teachers update own CV" ON storage.objects;
DROP POLICY IF EXISTS "Teachers delete own CV" ON storage.objects;
DROP POLICY IF EXISTS "Admins read all CVs" ON storage.objects;
DROP POLICY IF EXISTS "Participants can read mentorship attachments" ON storage.objects;
DROP POLICY IF EXISTS "Participants can upload mentorship attachments" ON storage.objects;
DROP POLICY IF EXISTS "Uploaders can delete their mentorship attachments" ON storage.objects;
DROP POLICY IF EXISTS "reporters upload own evidence" ON storage.objects;
DROP POLICY IF EXISTS "reporters read own evidence" ON storage.objects;
DROP POLICY IF EXISTS "reporters delete own evidence" ON storage.objects;

-- 4. Drop teacher-only profile columns
ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS cnic,
  DROP COLUMN IF EXISTS cnic_dob,
  DROP COLUMN IF EXISTS cv_path,
  DROP COLUMN IF EXISTS cv_status,
  DROP COLUMN IF EXISTS cv_note,
  DROP COLUMN IF EXISTS cv_confidence,
  DROP COLUMN IF EXISTS cv_submitted_at;

-- 5. Rebuild app_role without 'teacher'
DELETE FROM public.user_roles WHERE role = 'teacher';

ALTER TYPE public.app_role RENAME TO app_role_old;
CREATE TYPE public.app_role AS ENUM ('student', 'admin');

ALTER TABLE public.user_roles
  ALTER COLUMN role TYPE public.app_role USING role::text::public.app_role;

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role_old) CASCADE;
DROP TYPE public.app_role_old;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;