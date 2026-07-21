DROP POLICY IF EXISTS "Lectures viewable by everyone" ON public.lectures;
CREATE POLICY "Authenticated can view lectures" ON public.lectures FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.lectures FROM anon;

DROP POLICY IF EXISTS "Recipient can mark read" ON public.mentorship_messages;
DROP POLICY IF EXISTS "Sender can update own messages" ON public.mentorship_messages;

CREATE POLICY "Recipient can mark read" ON public.mentorship_messages
  FOR UPDATE TO authenticated
  USING (
    auth.uid() <> sender_id AND EXISTS (
      SELECT 1 FROM public.mentorships m
      WHERE m.id = mentorship_messages.mentorship_id
        AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
    )
  )
  WITH CHECK (
    auth.uid() <> sender_id AND EXISTS (
      SELECT 1 FROM public.mentorships m
      WHERE m.id = mentorship_messages.mentorship_id
        AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
    )
  );

CREATE POLICY "Sender can update own messages" ON public.mentorship_messages
  FOR UPDATE TO authenticated
  USING (auth.uid() = sender_id)
  WITH CHECK (auth.uid() = sender_id);