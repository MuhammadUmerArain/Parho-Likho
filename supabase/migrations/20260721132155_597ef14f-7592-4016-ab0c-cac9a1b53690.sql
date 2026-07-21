REVOKE SELECT (cnic, cnic_dob, cv_note) ON public.profiles FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.get_my_teacher_details()
RETURNS TABLE(cnic text, cnic_dob date, cv_note text, cv_status text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.cnic, p.cnic_dob, p.cv_note, p.cv_status
  FROM public.profiles p
  WHERE p.id = auth.uid()
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_teacher_details() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_teacher_details() TO authenticated;