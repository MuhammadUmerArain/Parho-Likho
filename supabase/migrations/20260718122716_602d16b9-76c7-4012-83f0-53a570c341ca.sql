ALTER TABLE public.lectures REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lectures;