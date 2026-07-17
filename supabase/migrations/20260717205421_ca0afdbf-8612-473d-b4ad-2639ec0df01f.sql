
CREATE TABLE public.mentorship_message_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES public.mentorship_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);

CREATE INDEX mentorship_message_reactions_message_idx ON public.mentorship_message_reactions(message_id);

GRANT SELECT, INSERT, DELETE ON public.mentorship_message_reactions TO authenticated;
GRANT ALL ON public.mentorship_message_reactions TO service_role;

ALTER TABLE public.mentorship_message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view reactions"
ON public.mentorship_message_reactions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mentorship_messages msg
    JOIN public.mentorships m ON m.id = msg.mentorship_id
    WHERE msg.id = mentorship_message_reactions.message_id
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
);

CREATE POLICY "Users can add their own reactions"
ON public.mentorship_message_reactions FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM public.mentorship_messages msg
    JOIN public.mentorships m ON m.id = msg.mentorship_id
    WHERE msg.id = mentorship_message_reactions.message_id
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
);

CREATE POLICY "Users can remove their own reactions"
ON public.mentorship_message_reactions FOR DELETE
TO authenticated
USING (user_id = auth.uid());

ALTER PUBLICATION supabase_realtime ADD TABLE public.mentorship_message_reactions;
