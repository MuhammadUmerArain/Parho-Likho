
CREATE TABLE public.quiz_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  score INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  best_streak INTEGER NOT NULL DEFAULT 0,
  accuracy NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.quiz_scores TO authenticated;
GRANT ALL ON public.quiz_scores TO service_role;

ALTER TABLE public.quiz_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view quiz scores"
  ON public.quiz_scores FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users insert own quiz scores"
  ON public.quiz_scores FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_quiz_scores_user ON public.quiz_scores(user_id);
CREATE INDEX idx_quiz_scores_created ON public.quiz_scores(created_at DESC);
CREATE INDEX idx_quiz_scores_score ON public.quiz_scores(score DESC);

CREATE OR REPLACE FUNCTION public.get_quiz_leaderboard(p_period text DEFAULT 'all', p_limit integer DEFAULT 20)
RETURNS TABLE(
  user_id uuid,
  full_name text,
  avatar_url text,
  plays bigint,
  best_score integer,
  avg_score numeric,
  best_streak integer
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    q.user_id,
    COALESCE(p.full_name, 'Player') AS full_name,
    p.avatar_url,
    COUNT(*)::bigint AS plays,
    MAX(q.score)::int AS best_score,
    ROUND(AVG(q.score)::numeric, 1) AS avg_score,
    MAX(q.best_streak)::int AS best_streak
  FROM public.quiz_scores q
  LEFT JOIN public.profiles p ON p.id = q.user_id
  WHERE (p_period <> 'weekly' OR q.created_at >= (now() - interval '7 days'))
  GROUP BY q.user_id, p.full_name, p.avatar_url
  ORDER BY best_score DESC NULLS LAST, avg_score DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
$$;
