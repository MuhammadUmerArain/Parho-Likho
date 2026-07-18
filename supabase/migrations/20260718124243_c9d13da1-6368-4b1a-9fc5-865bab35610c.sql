
CREATE TABLE public.lecture_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL,
  action text NOT NULL,
  outcome text NOT NULL,
  reason text,
  title text,
  subject text,
  meeting_url text,
  recording_url text,
  is_live boolean,
  scheduled_at timestamptz,
  lecture_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.lecture_audit_log TO authenticated;
GRANT ALL ON public.lecture_audit_log TO service_role;

ALTER TABLE public.lecture_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers insert own audit entries"
  ON public.lecture_audit_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers view own audit entries"
  ON public.lecture_audit_log FOR SELECT TO authenticated
  USING (auth.uid() = teacher_id);

CREATE POLICY "Admins view all audit entries"
  ON public.lecture_audit_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX lecture_audit_log_teacher_created_idx
  ON public.lecture_audit_log (teacher_id, created_at DESC);
