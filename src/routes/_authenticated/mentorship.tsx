import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser, useIsTeacher } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { Send, UserPlus, Check, CheckCheck, X, MessageSquare, Search, ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import { markMentorshipRead, useUnreadPerMentorship } from "@/hooks/use-unread-mentorships";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/mentorship")({
  head: () => ({ meta: [{ title: "Mentorship — Parho Likho" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    open: typeof s.open === "string" ? s.open : undefined,
  }),
  component: MentorshipPage,
});

type Profile = { id: string; full_name: string | null; avatar_url: string | null; bio: string | null; exam_target: string | null };
type Mentorship = {
  id: string;
  student_id: string;
  teacher_id: string;
  status: string;
  created_at: string;
  student?: Profile | null;
  teacher?: Profile | null;
};
type Msg = { id: string; mentorship_id: string; sender_id: string; body: string; created_at: string; read_at?: string | null; edited_at?: string | null; deleted_at?: string | null };
type Reaction = { id: string; message_id: string; user_id: string; emoji: string };

const REACTION_EMOJIS = ["👍", "😂", "😮", "😢", "🙏", "🎉"];

function initials(name?: string | null) {
  if (!name) return "?";
  return name.split(" ").map((s) => s[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

function MentorshipPage() {
  const { data: user } = useCurrentUser();
  const isTeacher = useIsTeacher();
  const { open } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(open ?? null);

  useEffect(() => {
    if (open && open !== selectedId) setSelectedId(open);
  }, [open, selectedId]);

  const handleSelect = (id: string | null) => {
    setSelectedId(id);
    navigate({ search: { open: id ?? undefined }, replace: true });
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6">
      <div className="mb-4">
        <h1 className="text-2xl md:text-3xl font-bold">Mentorship</h1>
        <p className="text-muted-foreground text-sm">
          {isTeacher ? "Manage requests and chat with your students." : "Find teachers, request guidance, and chat 1:1."}
        </p>
      </div>

      {selectedId ? (
        <ChatView mentorshipId={selectedId} userId={user.id} onBack={() => handleSelect(null)} />
      ) : (
        <Tabs defaultValue={isTeacher ? "requests" : "mine"}>
          <TabsList>
            <TabsTrigger value="mine">My mentorships</TabsTrigger>
            {isTeacher ? (
              <TabsTrigger value="requests">Requests</TabsTrigger>
            ) : (
              <TabsTrigger value="find">Find a teacher</TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="mine" className="mt-4">
            <MyMentorships userId={user.id} isTeacher={isTeacher} onOpen={handleSelect} />
          </TabsContent>
          {isTeacher ? (
            <TabsContent value="requests" className="mt-4">
              <TeacherRequests userId={user.id} onOpen={handleSelect} />
            </TabsContent>
          ) : (
            <TabsContent value="find" className="mt-4">
              <FindTeachers studentId={user.id} />
            </TabsContent>
          )}
        </Tabs>
      )}
    </div>
  );
}

function MyMentorships({ userId, isTeacher, onOpen }: { userId: string; isTeacher: boolean; onOpen: (id: string) => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["mentorships", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorships")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as Mentorship[];
      const otherIds = Array.from(new Set(rows.map((m) => (m.student_id === userId ? m.teacher_id : m.student_id))));
      if (otherIds.length === 0) return rows;
      const { data: profs } = await supabase.from("profiles").select("id, full_name, avatar_url, bio, exam_target").in("id", otherIds);
      const map = new Map((profs ?? []).map((p) => [p.id, p as Profile]));
      return rows.map((m) => ({ ...m, student: map.get(m.student_id) ?? null, teacher: map.get(m.teacher_id) ?? null }));
    },
  });

  const ids = useMemo(() => (data ?? []).map((m) => m.id), [data]);
  const unread = useUnreadPerMentorship(ids);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!data?.length) {
    return (
      <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">
        No active mentorships yet. {isTeacher ? "Accept a request to get started." : "Find a teacher to request mentorship."}
      </CardContent></Card>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.map((m) => {
        const other = userId === m.student_id ? m.teacher : m.student;
        const count = unread[m.id] ?? 0;
        return (
          <Card key={m.id} className="cursor-pointer hover:border-primary transition-colors" onClick={() => onOpen(m.id)}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="relative">
                <Avatar>
                  <AvatarImage src={other?.avatar_url ?? undefined} />
                  <AvatarFallback>{initials(other?.full_name)}</AvatarFallback>
                </Avatar>
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center ring-2 ring-background">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`truncate ${count > 0 ? "font-semibold" : "font-medium"}`}>{other?.full_name ?? "Unknown"}</p>
                  {count > 0 && <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">{count > 9 ? "9+ new" : `${count} new`}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{other?.bio ?? (userId === m.student_id ? "Teacher" : "Student")}</p>
              </div>
              <MessageSquare className={`h-4 w-4 ${count > 0 ? "text-primary" : "text-muted-foreground"}`} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function TeacherRequests({ userId, onOpen }: { userId: string; onOpen: (id: string) => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["mentorship-requests", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mentorships")
        .select("*")
        .eq("teacher_id", userId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as Mentorship[];
      const ids = rows.map((r) => r.student_id);
      if (!ids.length) return rows;
      const { data: profs } = await supabase.from("profiles").select("id, full_name, avatar_url, bio, exam_target").in("id", ids);
      const map = new Map((profs ?? []).map((p) => [p.id, p as Profile]));
      return rows.map((m) => ({ ...m, student: map.get(m.student_id) ?? null }));
    },
  });

  const respond = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "active" | "declined" }) => {
      const { error } = await supabase.from("mentorships").update({ status }).eq("id", id);
      if (error) throw error;
      return { id, status };
    },
    onSuccess: ({ status, id }) => {
      qc.invalidateQueries({ queryKey: ["mentorship-requests", userId] });
      qc.invalidateQueries({ queryKey: ["mentorships", userId] });
      toast.success(status === "active" ? "Request accepted" : "Request declined");
      if (status === "active") onOpen(id);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!data?.length) {
    return <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No pending requests.</CardContent></Card>;
  }

  return (
    <div className="space-y-3">
      {data.map((m) => (
        <Card key={m.id}>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar className="h-11 w-11 shrink-0">
                <AvatarImage src={m.student?.avatar_url ?? undefined} />
                <AvatarFallback>{initials(m.student?.full_name)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{m.student?.full_name ?? "Student"}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {m.student?.exam_target ? `Targeting ${m.student.exam_target}` : "Requested mentorship"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 sm:shrink-0">
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => respond.mutate({ id: m.id, status: "declined" })}
                disabled={respond.isPending}
              >
                <X className="h-4 w-4 mr-1" /> Decline
              </Button>
              <Button
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => respond.mutate({ id: m.id, status: "active" })}
                disabled={respond.isPending}
              >
                <Check className="h-4 w-4 mr-1" /> Accept
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function FindTeachers({ studentId }: { studentId: string }) {
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data: teachers, isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const { data: roleRows, error } = await supabase.from("user_roles").select("user_id").eq("role", "teacher");
      if (error) throw error;
      const ids = (roleRows ?? []).map((r) => r.user_id);
      if (!ids.length) return [] as Profile[];
      const { data: profs, error: pe } = await supabase.from("profiles").select("id, full_name, avatar_url, bio, exam_target").in("id", ids);
      if (pe) throw pe;
      return (profs ?? []) as Profile[];
    },
  });

  const { data: existing } = useQuery({
    queryKey: ["my-mentorships-status", studentId],
    queryFn: async () => {
      const { data, error } = await supabase.from("mentorships").select("id, teacher_id, status").eq("student_id", studentId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const statusFor = useMemo(() => {
    const map = new Map<string, string>();
    (existing ?? []).forEach((r) => map.set(r.teacher_id, r.status));
    return map;
  }, [existing]);

  const request = useMutation({
    mutationFn: async (teacherId: string) => {
      const { error } = await supabase.from("mentorships").insert({ student_id: studentId, teacher_id: teacherId, status: "pending" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-mentorships-status", studentId] });
      toast.success("Request sent");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = (teachers ?? []).filter((t) =>
    q ? (t.full_name ?? "").toLowerCase().includes(q.toLowerCase()) || (t.bio ?? "").toLowerCase().includes(q.toLowerCase()) : true,
  );

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search teachers…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">No teachers found.</CardContent></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((t) => {
            const status = statusFor.get(t.id);
            return (
              <Card key={t.id}>
                <CardContent className="p-4 flex items-start gap-3">
                  <Avatar><AvatarImage src={t.avatar_url ?? undefined} /><AvatarFallback>{initials(t.full_name)}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{t.full_name ?? "Teacher"}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">{t.bio ?? "No bio yet."}</p>
                    <div className="mt-3">
                      {status === "active" ? (
                        <Badge variant="secondary">Connected</Badge>
                      ) : status === "pending" ? (
                        <Badge variant="outline">Requested</Badge>
                      ) : status === "declined" ? (
                        <Badge variant="destructive">Declined</Badge>
                      ) : (
                        <Button size="sm" onClick={() => request.mutate(t.id)} disabled={request.isPending}>
                          <UserPlus className="h-4 w-4 mr-1" /> Request mentorship
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ChatView({ mentorshipId, userId, onBack }: { mentorshipId: string; userId: string; onBack: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [other, setOther] = useState<Profile | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const didInitialScrollRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const [pressedId, setPressedId] = useState<string | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressedId(null);
  };

  const startLongPress = (id: string, disabled: boolean) => {
    if (disabled) return;
    // Close any currently-open popup so only one exists at a time.
    setPickerFor((prev) => (prev && prev !== id ? null : prev));
    longPressFiredRef.current = false;
    setPressedId(id);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      setPickerFor(id);
      setPressedId(null);
      if (navigator.vibrate) navigator.vibrate(15);
    }, 450);
  };



  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    const root = scrollRootRef.current;
    const viewport = root?.querySelector<HTMLElement>("[data-radix-scroll-area-viewport]");
    if (viewport) {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior });
    }
    bottomRef.current?.scrollIntoView({ block: "end", behavior });
  };

  useEffect(() => {
    didInitialScrollRef.current = false;
    setLoaded(false);
    setMessages([]);
    setReactions([]);
    setEditingId(null);
  }, [mentorshipId]);

  const markRead = async (msgs: Msg[]) => {
    const ids = msgs.filter((m) => m.sender_id !== userId && !m.read_at && !m.deleted_at).map((m) => m.id);
    if (ids.length === 0) return;
    await supabase
      .from("mentorship_messages")
      .update({ read_at: new Date().toISOString() })
      .in("id", ids);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: m } = await supabase.from("mentorships").select("*").eq("id", mentorshipId).maybeSingle();
      if (m) {
        const otherId = m.student_id === userId ? m.teacher_id : m.student_id;
        const { data: p } = await supabase.from("profiles").select("id, full_name, avatar_url, bio, exam_target").eq("id", otherId).maybeSingle();
        if (mounted) setOther((p as Profile) ?? null);
      }
      const { data: msgs } = await supabase
        .from("mentorship_messages")
        .select("*")
        .eq("mentorship_id", mentorshipId)
        .order("created_at", { ascending: true });
      const list = (msgs ?? []) as Msg[];
      if (mounted) {
        setMessages(list);
        setLoaded(true);
      }
      if (list.length > 0) {
        const { data: rx } = await supabase
          .from("mentorship_message_reactions")
          .select("id, message_id, user_id, emoji")
          .in("message_id", list.map((m) => m.id));
        if (mounted) setReactions((rx ?? []) as Reaction[]);
      }
      markMentorshipRead(mentorshipId);
      markRead(list);
    })();

    const channel = supabase
      .channel(`mentorship-${mentorshipId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mentorship_messages", filter: `mentorship_id=eq.${mentorshipId}` },
        (payload) => {
          const m = payload.new as Msg;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          markMentorshipRead(mentorshipId);
          if (m.sender_id !== userId) markRead([m]);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "mentorship_messages", filter: `mentorship_id=eq.${mentorshipId}` },
        (payload) => {
          const m = payload.new as Msg;
          setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mentorship_message_reactions" },
        (payload) => {
          const r = payload.new as Reaction;
          setReactions((prev) => {
            if (prev.some((x) => x.id === r.id)) return prev;
            // Only keep reactions for messages in this chat
            return [...prev, r];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "mentorship_message_reactions" },
        (payload) => {
          const r = payload.old as Partial<Reaction>;
          setReactions((prev) => prev.filter((x) => x.id !== r.id));
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [mentorshipId, userId]);

  useEffect(() => {
    if (!loaded || didInitialScrollRef.current) return;
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollToBottom("smooth");
        didInitialScrollRef.current = true;
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, [loaded, messages.length]);

  useEffect(() => {
    if (!didInitialScrollRef.current) return;
    scrollToBottom("smooth");
  }, [messages.length]);

  const send = async () => {
    const body = input.trim();
    if (!body || sending) return;
    setSending(true);
    const { error } = await supabase.from("mentorship_messages").insert({ mentorship_id: mentorshipId, sender_id: userId, body });
    setSending(false);
    if (error) return toast.error(error.message);
    setInput("");
  };

  const beginEdit = (m: Msg) => {
    setEditingId(m.id);
    setEditValue(m.body);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const body = editValue.trim();
    if (!body) return;
    const id = editingId;
    setEditingId(null);
    const { error } = await supabase
      .from("mentorship_messages")
      .update({ body, edited_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
  };

  const doDelete = async () => {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    const { error } = await supabase
      .from("mentorship_messages")
      .update({ deleted_at: new Date().toISOString(), body: "" })
      .eq("id", id);
    if (error) toast.error(error.message);
  };

  const toggleReaction = async (messageId: string, emoji: string) => {
    const existing = reactions.find(
      (r) => r.message_id === messageId && r.user_id === userId && r.emoji === emoji,
    );
    if (existing) {
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
      const { error } = await supabase
        .from("mentorship_message_reactions")
        .delete()
        .eq("id", existing.id);
      if (error) toast.error(error.message);
    } else {
      const { data, error } = await supabase
        .from("mentorship_message_reactions")
        .insert({ message_id: messageId, user_id: userId, emoji })
        .select("id, message_id, user_id, emoji")
        .maybeSingle();
      if (error) return toast.error(error.message);
      if (data) setReactions((prev) => (prev.some((r) => r.id === data.id) ? prev : [...prev, data as Reaction]));
    }
  };

  const reactionsByMessage = useMemo(() => {
    const map = new Map<string, Reaction[]>();
    for (const r of reactions) {
      const arr = map.get(r.message_id) ?? [];
      arr.push(r);
      map.set(r.message_id, arr);
    }
    return map;
  }, [reactions]);

  return (
    <Card className="flex flex-col h-[calc(100vh-12rem)]">
      <CardHeader className="border-b py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
          <Avatar className="h-9 w-9"><AvatarImage src={other?.avatar_url ?? undefined} /><AvatarFallback>{initials(other?.full_name)}</AvatarFallback></Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base truncate">{other?.full_name ?? "Chat"}</CardTitle>
            <p className="text-xs text-muted-foreground truncate">{other?.bio ?? ""}</p>
          </div>
        </div>
      </CardHeader>
      <ScrollArea className="flex-1" ref={scrollRootRef as never}>
        <div className="p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">Say hi to start the conversation.</p>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === userId;
              const deleted = !!m.deleted_at;
              const editing = editingId === m.id;
              const msgReactions = reactionsByMessage.get(m.id) ?? [];
              const grouped = new Map<string, { count: number; mine: boolean }>();
              for (const r of msgReactions) {
                const g = grouped.get(r.emoji) ?? { count: 0, mine: false };
                g.count += 1;
                if (r.user_id === userId) g.mine = true;
                grouped.set(r.emoji, g);
              }
              return (
                <div key={m.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div className={`flex ${mine ? "justify-end" : "justify-start"} w-full`}>
                    <Popover open={pickerFor === m.id} onOpenChange={(o) => setPickerFor(o ? m.id : null)}>
                      <PopoverAnchor asChild>
                        <div
                          onPointerDown={(e) => {
                            if (e.pointerType === "mouse" && e.button !== 0) return;
                            startLongPress(m.id, deleted || editing);
                          }}
                          onPointerUp={clearLongPress}
                          onPointerLeave={clearLongPress}
                          onPointerCancel={clearLongPress}
                          onContextMenu={(e) => {
                            if (deleted || editing) return;
                            e.preventDefault();
                            clearLongPress();
                            setPickerFor(m.id);
                          }}
                          onClick={(e) => {
                            if (longPressFiredRef.current) {
                              e.preventDefault();
                              e.stopPropagation();
                              longPressFiredRef.current = false;
                            }
                          }}
                          className={`relative rounded-2xl px-3.5 py-2 max-w-[75%] text-sm cursor-pointer select-none transition-all duration-200 ${pressedId === m.id ? "scale-95 opacity-80" : "scale-100"} ${mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted rounded-bl-md"} ${deleted ? "italic opacity-70" : ""}`}
                        >
                          {editing ? (
                            <div className="flex flex-col gap-2 min-w-[200px]">
                              <Input
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveEdit(); }
                                  if (e.key === "Escape") { setEditingId(null); }
                                }}
                                className="h-8 bg-background text-foreground"
                              />
                              <div className="flex gap-2 justify-end">
                                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                                <Button size="sm" onClick={saveEdit}>Save</Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="whitespace-pre-wrap break-words">
                                {deleted ? "This message was deleted" : m.body}
                              </p>
                              <div className={`flex items-center gap-1 mt-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                                <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                {m.edited_at && !deleted && <span>· edited</span>}
                                {mine && !deleted && (
                                  m.read_at ? <CheckCheck className="h-3 w-3 ml-0.5" /> : <Check className="h-3 w-3 ml-0.5" />
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </PopoverAnchor>
                      <PopoverContent
                        className="w-auto p-0 border-0 bg-transparent shadow-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom-2 data-[state=open]:duration-200 data-[state=closed]:duration-150"
                        align={mine ? "end" : "start"}
                        side="top"
                        sideOffset={10}
                      >
                        <div
                          className="flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-popover border border-border/60 shadow-lg backdrop-blur touch-none will-change-transform transition-transform duration-200 ease-out"
                          onPointerDown={(e) => {
                            const el = e.currentTarget;
                            el.dataset.startY = String(e.clientY);
                            el.dataset.dragging = "1";
                            el.style.transition = "none";
                            el.setPointerCapture?.(e.pointerId);
                          }}
                          onPointerMove={(e) => {
                            const el = e.currentTarget;
                            if (el.dataset.dragging !== "1") return;
                            const dy = e.clientY - Number(el.dataset.startY || 0);
                            if (dy > 0) {
                              el.style.transform = `translateY(${dy}px)`;
                              el.style.opacity = String(Math.max(0.2, 1 - dy / 160));
                            }
                          }}
                          onPointerUp={(e) => {
                            const el = e.currentTarget;
                            const dy = e.clientY - Number(el.dataset.startY || 0);
                            el.dataset.dragging = "0";
                            el.style.transition = "";
                            if (dy > 48) {
                              setPickerFor(null);
                            } else {
                              el.style.transform = "";
                              el.style.opacity = "";
                            }
                          }}
                          onPointerCancel={(e) => {
                            const el = e.currentTarget;
                            el.dataset.dragging = "0";
                            el.style.transition = "";
                            el.style.transform = "";
                            el.style.opacity = "";
                          }}
                        >
                          {REACTION_EMOJIS.map((e) => (
                            <button
                              key={e}
                              type="button"
                              className="text-[19px] sm:text-[22px] leading-none h-8 w-8 sm:h-10 sm:w-10 shrink-0 flex items-center justify-center rounded-full hover:bg-muted active:scale-90 transition-transform duration-150"
                              onClick={() => { toggleReaction(m.id, e); setPickerFor(null); }}
                            >
                              {e}
                            </button>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  {pickerFor === m.id && mine && !deleted && !editing && (
                    <div
                      className={`mt-1.5 flex flex-col p-1 min-w-[180px] rounded-2xl bg-popover border border-border/60 shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200 ${mine ? "self-end" : "self-start"}`}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-muted transition-colors text-left"
                        onClick={() => { beginEdit(m); setPickerFor(null); }}
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl hover:bg-destructive/10 text-destructive transition-colors text-left"
                        onClick={() => { setConfirmDeleteId(m.id); setPickerFor(null); }}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    </div>
                  )}

                  {grouped.size > 0 && !deleted && (
                    <div className={`flex flex-wrap gap-1 mt-1 ${mine ? "justify-end" : "justify-start"} max-w-[75%]`}>
                      {Array.from(grouped.entries()).map(([emoji, { count, mine: reactedByMe }]) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => toggleReaction(m.id, emoji)}
                          className={`flex items-center gap-1 text-xs rounded-full px-2 py-0.5 border transition-colors ${reactedByMe ? "bg-primary/15 border-primary/40 text-foreground" : "bg-muted/60 border-transparent hover:bg-muted"}`}
                        >
                          <span className="leading-none">{emoji}</span>
                          <span className="text-[10px] font-medium">{count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>
      <div className="border-t p-3 flex gap-2">
        <Input
          placeholder="Type a message…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button onClick={send} disabled={sending || !input.trim()}><Send className="h-4 w-4" /></Button>
      </div>

      <AlertDialog open={!!confirmDeleteId} onOpenChange={(o) => !o && setConfirmDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete message?</AlertDialogTitle>
            <AlertDialogDescription>
              This message will be removed for everyone in the conversation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
