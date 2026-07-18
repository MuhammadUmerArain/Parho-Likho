import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";

const READ_KEY = (mid: string) => `pl-mentorship-read:${mid}`;
const READ_EVENT = "pl-mentorship-read-changed";

export function markMentorshipRead(mentorshipId: string) {
  try {
    localStorage.setItem(READ_KEY(mentorshipId), new Date().toISOString());
    window.dispatchEvent(new CustomEvent(READ_EVENT, { detail: { mentorshipId } }));
  } catch { /* noop */ }
}

function getLastRead(mentorshipId: string): number {
  try {
    const v = localStorage.getItem(READ_KEY(mentorshipId));
    return v ? Date.parse(v) : 0;
  } catch {
    return 0;
  }
}

/**
 * Returns { conversations, messages } — number of active mentorships that have
 * unread messages, and total unread message count.
 */
export function useUnreadMentorships() {
  const { data: user } = useCurrentUser();
  const [state, setState] = useState({ conversations: 0, messages: 0 });

  const recompute = useCallback(async () => {
    if (!user) {
      setState({ conversations: 0, messages: 0 });
      return;
    }
    const { data: mships } = await supabase
      .from("mentorships")
      .select("id")
      .eq("status", "active");
    const ids = (mships ?? []).map((m) => m.id);
    if (ids.length === 0) {
      setState({ conversations: 0, messages: 0 });
      return;
    }
    const { data: msgs } = await supabase
      .from("mentorship_messages")
      .select("mentorship_id, sender_id, created_at")
      .in("mentorship_id", ids)
      .neq("sender_id", user.id);

    const perMship = new Map<string, number>();
    (msgs ?? []).forEach((m) => {
      const t = Date.parse(m.created_at as string);
      const lr = getLastRead(m.mentorship_id as string);
      if (t > lr) {
        perMship.set(m.mentorship_id as string, (perMship.get(m.mentorship_id as string) ?? 0) + 1);
      }
    });
    let convs = 0;
    let total = 0;
    perMship.forEach((count) => { convs += 1; total += count; });
    setState({ conversations: convs, messages: total });
  }, [user]);

  useEffect(() => {
    void recompute();
    if (!user) return;

    const channel = supabase
      .channel(`unread-mentorships-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mentorship_messages" },
        () => { void recompute(); },
      )
      .subscribe();

    const onRead = () => { void recompute(); };
    window.addEventListener(READ_EVENT, onRead);
    window.addEventListener("focus", onRead);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener(READ_EVENT, onRead);
      window.removeEventListener("focus", onRead);
    };
  }, [user, recompute]);

  return state;
}

/**
 * Returns a map of mentorshipId -> unread message count for the current user.
 */
export function useUnreadPerMentorship(mentorshipIds: string[]) {
  const { data: user } = useCurrentUser();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const key = mentorshipIds.slice().sort().join(",");

  const recompute = useCallback(async () => {
    if (!user || mentorshipIds.length === 0) {
      setCounts({});
      return;
    }
    const { data: msgs } = await supabase
      .from("mentorship_messages")
      .select("mentorship_id, sender_id, created_at")
      .in("mentorship_id", mentorshipIds)
      .neq("sender_id", user.id);

    const per: Record<string, number> = {};
    (msgs ?? []).forEach((m) => {
      const mid = m.mentorship_id as string;
      const t = Date.parse(m.created_at as string);
      const lr = getLastRead(mid);
      if (t > lr) per[mid] = (per[mid] ?? 0) + 1;
    });
    setCounts(per);
  }, [user, key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void recompute();
    if (!user || mentorshipIds.length === 0) return;

    const channel = supabase
      .channel(`unread-per-mentorship-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mentorship_messages" },
        (payload) => {
          const mid = (payload.new as { mentorship_id?: string }).mentorship_id;
          if (mid && mentorshipIds.includes(mid)) void recompute();
        },
      )
      .subscribe();

    const onRead = () => { void recompute(); };
    window.addEventListener(READ_EVENT, onRead);
    window.addEventListener("focus", onRead);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener(READ_EVENT, onRead);
      window.removeEventListener("focus", onRead);
    };
  }, [user, key, recompute]); // eslint-disable-line react-hooks/exhaustive-deps

  return counts;
}
