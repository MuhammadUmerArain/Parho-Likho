
-- Lock down SECURITY DEFINER function execution.
-- Trigger-only functions: revoke from everyone (only postgres/triggers invoke).
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_messages_when_blocked() FROM PUBLIC, anon, authenticated;

-- has_role is used inside RLS policies; only signed-in users need EXECUTE.
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- User-scoped helpers: authenticated only.
REVOKE ALL ON FUNCTION public.get_activity_dates(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_activity_dates(integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_teacher_details() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_teacher_details() TO authenticated, service_role;

-- Leaderboards: authenticated only (no anonymous access).
REVOKE ALL ON FUNCTION public.get_leaderboard(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_quiz_leaderboard(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_leaderboard(text, integer) TO authenticated, service_role;
