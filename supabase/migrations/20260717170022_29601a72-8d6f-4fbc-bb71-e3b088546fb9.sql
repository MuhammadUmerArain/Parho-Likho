
CREATE OR REPLACE FUNCTION public.get_leaderboard(p_period text DEFAULT 'all', p_limit int DEFAULT 20)
RETURNS TABLE (
  student_id uuid,
  full_name text,
  avatar_url text,
  attempts bigint,
  avg_score numeric,
  best_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ta.student_id,
    COALESCE(p.full_name, 'Student') AS full_name,
    p.avatar_url,
    COUNT(*)::bigint AS attempts,
    ROUND(AVG(ta.score)::numeric, 1) AS avg_score,
    ROUND(MAX(ta.score)::numeric, 1) AS best_score
  FROM public.test_attempts ta
  LEFT JOIN public.profiles p ON p.id = ta.student_id
  WHERE ta.score IS NOT NULL
    AND (p_period <> 'weekly' OR ta.submitted_at >= (now() - interval '7 days'))
  GROUP BY ta.student_id, p.full_name, p.avatar_url
  ORDER BY avg_score DESC NULLS LAST, attempts DESC
  LIMIT GREATEST(p_limit, 1);
$$;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, int) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_activity_dates(p_days int DEFAULT 30)
RETURNS TABLE (activity_date date)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;
GRANT EXECUTE ON FUNCTION public.get_activity_dates(int) TO authenticated;
