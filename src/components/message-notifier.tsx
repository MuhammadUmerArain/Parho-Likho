import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { toast } from "sonner";
import { MessageSquare } from "lucide-react";

type Msg = { id: string; mentorship_id: string; sender_id: string; body: string; created_at: string };

/**
 * Global listener: notifies the current user whenever a mentorship message
 * arrives from the other party (student -> mentor or mentor -> student).
 * Silent when the user is already viewing /mentorship.
 */
export function MessageNotifier() {
  const { data: user } = useCurrentUser();
  const router = useRouter();
  const senderCache = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const { data: mships } = await supabase
        .from("mentorships")
        .select("id")
        .eq("status", "active");
      if (cancelled) return;
      const ids = (mships ?? []).map((m) => m.id);
      if (ids.length === 0) return;

      channel = supabase
        .channel(`msg-notify-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "mentorship_messages" },
          async (payload) => {
            const m = payload.new as Msg;
            if (!ids.includes(m.mentorship_id)) return;
            if (m.sender_id === user.id) return;

            // Skip toast if the user is already viewing THIS conversation.
            if (typeof window !== "undefined" && window.location.pathname.startsWith("/mentorship")) {
              const params = new URLSearchParams(window.location.search);
              if (params.get("open") === m.mentorship_id) return;
            }

            let name = senderCache.current.get(m.sender_id);
            if (!name) {
              const { data: p } = await supabase
                .from("profiles")
                .select("full_name")
                .eq("id", m.sender_id)
                .maybeSingle();
              name = p?.full_name ?? "Someone";
              senderCache.current.set(m.sender_id, name);
            }

            const preview = m.body.length > 80 ? `${m.body.slice(0, 80)}…` : m.body;
            toast(`New message from ${name}`, {
              description: preview,
              icon: <MessageSquare className="h-4 w-4" />,
              action: {
                label: "Open",
                onClick: () =>
                  router.navigate({ to: "/mentorship", search: { open: m.mentorship_id } }),
              },
            });

            // Optional soft chime.
            try {
              const AudioCtx = (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
              if (AudioCtx) {
                const ctx = new AudioCtx();
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = "sine";
                o.frequency.value = 660;
                g.gain.value = 0.05;
                o.connect(g).connect(ctx.destination);
                o.start();
                o.stop(ctx.currentTime + 0.15);
                setTimeout(() => ctx.close(), 300);
              }
            } catch { /* noop */ }
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [user, router]);

  return null;
}
