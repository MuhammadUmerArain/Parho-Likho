import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  fetchNotifications,
  markAllRead,
  markRead,
  syncReminders,
  type AppNotification,
} from "@/lib/notifications";

export function NotificationBell() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  const refresh = useCallback(async (uid: string) => {
    setItems(await fetchNotifications(uid));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid || !active) return;
      setUserId(uid);
      try {
        await syncReminders(uid);
      } catch {
        // reminders are best-effort
      }
      if (active) await refresh(uid);
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  const unread = items.filter((n) => !n.read_at).length;

  async function handleOpen(open: boolean) {
    if (open && userId) await refresh(userId);
  }

  async function handleClick(n: AppNotification) {
    if (!n.read_at) {
      await markRead(n.id);
      setItems((prev) =>
        prev.map((i) => (i.id === n.id ? { ...i, read_at: new Date().toISOString() } : i)),
      );
    }
    if (n.link) navigate({ to: n.link });
  }

  return (
    <Popover onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {unread > 0 && userId ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-xs"
              onClick={async () => {
                await markAllRead(userId);
                setItems((prev) =>
                  prev.map((i) => ({ ...i, read_at: i.read_at ?? new Date().toISOString() })),
                );
              }}
            >
              <CheckCheck className="size-3.5" /> Mark all read
            </Button>
          ) : null}
        </div>
        <ScrollArea className="max-h-80">
          {items.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No reminders yet. Add tasks with due dates or exam dates to your calendar.
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleClick(n)}
                    className="flex w-full flex-col items-start gap-0.5 p-3 text-left transition-colors hover:bg-muted/60"
                  >
                    <span className="flex w-full items-center gap-2 text-sm font-medium">
                      {!n.read_at ? <span className="size-1.5 rounded-full bg-primary" /> : null}
                      {n.title}
                    </span>
                    {n.body ? (
                      <span className="text-xs text-muted-foreground">{n.body}</span>
                    ) : null}
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
