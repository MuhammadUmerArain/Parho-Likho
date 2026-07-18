
-- Restrict profiles to authenticated only (was public)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Authenticated can view profiles" ON public.profiles FOR SELECT TO authenticated USING (true);

-- Restrict materials to authenticated only
DROP POLICY IF EXISTS "Materials are viewable by everyone" ON public.materials;
CREATE POLICY "Authenticated can view materials" ON public.materials FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.materials FROM anon;

-- Quiz scores: only own
DROP POLICY IF EXISTS "Authenticated can view quiz scores" ON public.quiz_scores;
CREATE POLICY "Users view own quiz scores" ON public.quiz_scores FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- user_roles: only own
DROP POLICY IF EXISTS "Authenticated can view all roles" ON public.user_roles;

-- Revoke EXECUTE on SECURITY DEFINER functions from anon/public where not needed
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_leaderboard(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_activity_dates(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_quiz_leaderboard(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.block_messages_when_blocked() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_activity_dates(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_quiz_leaderboard(text, integer) TO authenticated;

-- Also revoke anon read on profiles (defense in depth)
REVOKE SELECT ON public.profiles FROM anon;
REVOKE SELECT ON public.quiz_scores FROM anon;
REVOKE SELECT ON public.user_roles FROM anon;
