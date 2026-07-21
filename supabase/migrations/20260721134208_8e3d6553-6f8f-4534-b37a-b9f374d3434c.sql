
-- get_activity_dates only reads the caller's own tasks/test_attempts,
-- which RLS already permits. Convert to SECURITY INVOKER so it does
-- not run with elevated privileges.
CREATE OR REPLACE FUNCTION public.get_activity_dates(p_days integer DEFAULT 30)
 RETURNS TABLE(activity_date date)
 LANGUAGE sql
 STABLE
 SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  SELECT DISTINCT d::date AS activity_date FROM (
    SELECT (ta.submitted_at AT TIME ZONE 'UTC')::date AS d
    FROM public.test_attempts ta
    WHERE ta.student_id = auth.uid()
      AND ta.submitted_at IS NOT NULL
      AND ta.submitted_at >= (now() - (GREATEST(p_days, 1) || ' days')::interval)
    UNION ALL
    SELECT (t.created_at AT TIME ZONE 'UTC')::date AS d
    FROM public.tasks t
    WHERE t.user_id = auth.uid()
      AND t.done = true
      AND t.created_at >= (now() - (GREATEST(p_days, 1) || ' days')::interval)
  ) x
  ORDER BY activity_date DESC;
$function$;
