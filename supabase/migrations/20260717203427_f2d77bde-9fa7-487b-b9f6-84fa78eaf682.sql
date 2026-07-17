
ALTER TABLE public.mentorship_messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS edited_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Sender can update body (edit) or soft-delete their own messages.
-- Recipient can update read_at to mark as read.
DROP POLICY IF EXISTS "Sender can update own messages" ON public.mentorship_messages;
CREATE POLICY "Sender can update own messages"
ON public.mentorship_messages
FOR UPDATE
USING (sender_id = auth.uid())
WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "Recipient can mark read" ON public.mentorship_messages;
CREATE POLICY "Recipient can mark read"
ON public.mentorship_messages
FOR UPDATE
USING (
  sender_id <> auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.mentorships m
    WHERE m.id = mentorship_messages.mentorship_id
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
)
WITH CHECK (
  sender_id <> auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.mentorships m
    WHERE m.id = mentorship_messages.mentorship_id
      AND (m.student_id = auth.uid() OR m.teacher_id = auth.uid())
  )
);

-- Ensure UPDATE events include full row for realtime.
ALTER TABLE public.mentorship_messages REPLICA IDENTITY FULL;
