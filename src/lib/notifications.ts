import { supabase } from "@/integrations/supabase/client";

export type AppNotification = {
  id: string;
  title: string;
  body: string | null;
  kind: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

/**
 * Builds reminder notifications for the signed-in user from tasks and calendar
 * events. Rows are de-duplicated per day via the `dedupe_key` unique index.
 */
export async function syncReminders(userId: string) {
  const today = dayKey(new Date());
  const horizon = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const [{ data: tasks }, { data: events }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_at")
      .eq("user_id", userId)
      .eq("done", false)
      .not("due_at", "is", null)
      .lte("due_at", horizon),
    supabase
      .from("calendar_events")
      .select("id, title, starts_at, kind")
      .eq("user_id", userId)
      .gte("starts_at", new Date().toISOString())
      .lte("starts_at", horizon),
  ]);

  const rows: {
    user_id: string;
    title: string;
    body: string;
    kind: string;
    link: string;
    dedupe_key: string;
  }[] = [];

  for (const t of tasks ?? []) {
    if (!t.due_at) continue;
    const d = daysUntil(t.due_at);
    rows.push({
      user_id: userId,
      title: d < 0 ? "Task overdue" : d === 0 ? "Task due today" : `Task due in ${d} day${d === 1 ? "" : "s"}`,
      body: t.title,
      kind: "task",
      link: "/tasks",
      dedupe_key: `task:${t.id}:${today}`,
    });
  }

  for (const e of events ?? []) {
    const d = daysUntil(e.starts_at);
    rows.push({
      user_id: userId,
      title: d === 0 ? "Today on your calendar" : `Coming up in ${d} day${d === 1 ? "" : "s"}`,
      body: e.title,
      kind: e.kind === "exam" ? "exam" : "event",
      link: "/calendar",
      dedupe_key: `event:${e.id}:${today}`,
    });
  }

  if (!rows.length) return;
  await supabase.from("notifications").upsert(rows, {
    onConflict: "user_id,dedupe_key",
    ignoreDuplicates: true,
  });
}

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, kind, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  return (data ?? []) as AppNotification[];
}

export async function markAllRead(userId: string) {
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
}

export async function markRead(id: string) {
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
}
