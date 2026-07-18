
-- Trigger functions run as the table owner during trigger firing, so no role needs EXECUTE.
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_messages_when_blocked() FROM PUBLIC, anon, authenticated;
