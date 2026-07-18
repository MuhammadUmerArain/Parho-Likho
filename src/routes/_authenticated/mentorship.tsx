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
import { Send, UserPlus, Check, CheckCheck, X, MessageSquare, Search, ArrowLeft, Pencil, Trash2, Paperclip, FileText, Loader2, Download, MoreVertical, Ban, Flag } from "lucide-react";
import { markMentorshipRead, useUnreadPerMentorship } from "@/hooks/use-unread-mentorships";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { containsProfanity } from "@/lib/profanity";
import { ReportDialog } from "@/components/report-dialog";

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
type Msg = { id: string; mentorship_id: string; sender_id: string; body: string; created_at: string; read_at?: string | null; edited_at?: string | null; deleted_at?: string | null; attachment_path?: string | null; attachment_name?: string | null; attachment_type?: string | null; attachment_size?: number | null };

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
  
  const [other, setOther] = useState<Profile | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pressedId, setPressedId] = useState<string | null>(null);
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const didInitialScrollRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [confirmBlockOpen, setConfirmBlockOpen] = useState(false);
  const [confirmDeleteChatOpen, setConfirmDeleteChatOpen] = useState(false);
  const [blockState, setBlockState] = useState<"none" | "byMe" | "byThem">("none");

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressedId(null);
  };

  const startLongPress = (id: string, disabled: boolean, target: HTMLElement) => {
    if (disabled) return;
    longPressFiredRef.current = false;
    setPressedId(id);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      setPressedId(null);
      if (navigator.vibrate) navigator.vibrate(15);
      const rect = target.getBoundingClientRect();
      target.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      }));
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

  const refreshBlock = async (otherId: string) => {
    const { data } = await supabase
      .from("user_blocks")
      .select("blocker_id, blocked_id")
      .or(`and(blocker_id.eq.${userId},blocked_id.eq.${otherId}),and(blocker_id.eq.${otherId},blocked_id.eq.${userId})`);
    const rows = (data ?? []) as { blocker_id: string; blocked_id: string }[];
    if (rows.some((r) => r.blocker_id === userId)) setBlockState("byMe");
    else if (rows.some((r) => r.blocker_id === otherId)) setBlockState("byThem");
    else setBlockState("none");
  };

  useEffect(() => {
    let mounted = true;
    const rid = Math.random().toString(36).slice(2, 8);
    let blocksChannel: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      const { data: m } = await supabase.from("mentorships").select("*").eq("id", mentorshipId).maybeSingle();
      let otherId: string | null = null;
      if (m) {
        otherId = m.student_id === userId ? m.teacher_id : m.student_id;
        const { data: p } = await supabase.from("profiles").select("id, full_name, avatar_url, bio, exam_target").eq("id", otherId).maybeSingle();
        if (mounted) setOther((p as Profile) ?? null);
        if (otherId && mounted) {
          await refreshBlock(otherId);
          if (!mounted) return;
          const oid = otherId;
          blocksChannel = supabase
            .channel(`blocks-${mentorshipId}-${rid}`)
            .on("postgres_changes", { event: "*", schema: "public", table: "user_blocks" }, () => {
              refreshBlock(oid);
            })
            .subscribe();
        }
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
      markMentorshipRead(mentorshipId);
      markRead(list);
    })();

    const channel = supabase
      .channel(`mentorship-${mentorshipId}-${rid}`)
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
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
      if (blocksChannel) supabase.removeChannel(blocksChannel);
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
    if (containsProfanity(body)) {
      toast.error("Message blocked", { description: "Please avoid inappropriate or offensive language." });
      return;
    }
    setSending(true);
    const { error } = await supabase.from("mentorship_messages").insert({ mentorship_id: mentorshipId, sender_id: userId, body });
    setSending(false);
    if (error) {
      const msg = /disabled between these users/i.test(error.message)
        ? "You can't message this user (blocked)."
        : error.message;
      return toast.error(msg);
    }
    setInput("");
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      toast.error("File is too large (max 25 MB).");
      return;
    }
    setUploading(true);
    try {
      const safe = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${mentorshipId}/${userId}-${Date.now()}-${safe}`;
      const { error: upErr } = await supabase.storage
        .from("mentorship-attachments")
        .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("mentorship_messages").insert({
        mentorship_id: mentorshipId,
        sender_id: userId,
        body: "",
        attachment_path: path,
        attachment_name: file.name,
        attachment_type: file.type || "application/octet-stream",
        attachment_size: file.size,
      });
      if (insErr) throw insErr;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const beginEdit = (m: Msg) => {
    setEditingId(m.id);
    setEditValue(m.body);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const body = editValue.trim();
    if (!body) return;
    if (containsProfanity(body)) {
      toast.error("Message blocked", { description: "Please avoid inappropriate or offensive language." });
      return;
    }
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

  const doBlockUser = async () => {
    if (!other) return;
    setConfirmBlockOpen(false);
    const { error } = await supabase.from("user_blocks").insert({ blocker_id: userId, blocked_id: other.id });
    if (error) return toast.error(error.message);
    // Also end the mentorship so it disappears from active list
    await supabase.from("mentorships").update({ status: "blocked" }).eq("id", mentorshipId);
    toast.success(`${other.full_name ?? "User"} blocked`);
    onBack();
  };

  const submitReport = async () => {
    if (!other || !reportReason) return;
    setReportSubmitting(true);
    const { error } = await supabase.from("user_reports").insert({
      reporter_id: userId,
      reported_id: other.id,
      mentorship_id: mentorshipId,
      reason: reportReason,
      details: reportDetails.trim() || null,
    });
    setReportSubmitting(false);
    if (error) return toast.error(error.message);
    setReportOpen(false);
    setReportReason("");
    setReportDetails("");
    toast.success("Report submitted. Our team will review it.");
  };

  const doDeleteChat = async () => {
    setConfirmDeleteChatOpen(false);
    const { error } = await supabase.from("mentorship_messages").delete().eq("mentorship_id", mentorshipId);
    if (error) return toast.error(error.message);
    toast.success("Chat deleted");
    setMessages([]);
    onBack();
  };

  const doUnblock = async () => {
    if (!other) return;
    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", userId)
      .eq("blocked_id", other.id);
    if (error) return toast.error(error.message);
    await supabase.from("mentorships").update({ status: "active" }).eq("id", mentorshipId);
    setBlockState("none");
    toast.success(`${other.full_name ?? "User"} unblocked`);
  };

  const isBlocked = blockState !== "none";

  return (
    <Card className="flex flex-col h-[calc(100vh-12rem)]">
      <CardHeader className="border-b py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
          <Avatar className="h-9 w-9"><AvatarImage src={other?.avatar_url ?? undefined} /><AvatarFallback>{initials(other?.full_name)}</AvatarFallback></Avatar>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base truncate flex items-center gap-2">
              <span className="truncate">{other?.full_name ?? "Chat"}</span>
              {isBlocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 text-destructive text-[10px] font-medium px-2 py-0.5">
                  <Ban className="h-3 w-3" /> Blocked
                </span>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground truncate">{other?.bio ?? ""}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="More options">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[180px]">
              <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                <Flag className="h-4 w-4 mr-2" /> Report user
              </DropdownMenuItem>
              {blockState === "byMe" ? (
                <DropdownMenuItem onSelect={doUnblock}>
                  <Ban className="h-4 w-4 mr-2" /> Unblock user
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onSelect={() => setConfirmBlockOpen(true)}
                  disabled={blockState === "byThem"}
                  className="text-destructive focus:text-destructive"
                >
                  <Ban className="h-4 w-4 mr-2" /> Block user
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setConfirmDeleteChatOpen(true)} className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" /> Delete chat
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
              return (
                <div key={m.id} className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div className={`flex ${mine ? "justify-end" : "justify-start"} w-full`}>
                    <ContextMenu>
                      <ContextMenuTrigger asChild disabled={!mine || deleted || editing}>
                        <div
                          onPointerDown={(e) => {
                            if (e.pointerType === "mouse" && e.button !== 0) return;
                            if (e.pointerType !== "touch") return;
                            startLongPress(m.id, deleted || editing, e.currentTarget);
                          }}
                          onPointerUp={clearLongPress}
                          onPointerLeave={clearLongPress}
                          onPointerCancel={clearLongPress}
                          onPointerMove={clearLongPress}
                          className={`relative rounded-2xl px-3.5 py-2 max-w-[75%] text-sm select-none transition-all duration-200 ${pressedId === m.id ? "scale-95 opacity-80" : "scale-100"} ${mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted rounded-bl-md"} ${deleted ? "italic opacity-70" : ""}`}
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
                              {m.attachment_path && !deleted && (
                                <AttachmentView path={m.attachment_path} name={m.attachment_name} type={m.attachment_type} size={m.attachment_size} mine={mine} />
                              )}
                              {(deleted || m.body) && (
                                <p className="whitespace-pre-wrap break-words">
                                  {deleted ? "This message was deleted" : m.body}
                                </p>
                              )}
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
                      </ContextMenuTrigger>
                      <ContextMenuContent className="min-w-[160px]">
                        <ContextMenuItem onSelect={() => beginEdit(m)}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </ContextMenuItem>
                        <ContextMenuItem
                          onSelect={() => setConfirmDeleteId(m.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  </div>
                </div>
              );
            })
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>
      {isBlocked ? (
        <div className="border-t p-4 bg-muted/40 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Ban className="h-4 w-4 text-destructive" />
            {blockState === "byMe" ? (
              <span>You blocked {other?.full_name ?? "this user"}. You can't send or receive messages.</span>
            ) : (
              <span>You can no longer message {other?.full_name ?? "this user"}.</span>
            )}
          </div>
          {blockState === "byMe" && (
            <Button size="sm" variant="outline" onClick={doUnblock}>Unblock</Button>
          )}
        </div>
      ) : (
        <div className="border-t p-3 flex gap-2 items-center">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip"
            onChange={handleFilePick}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            aria-label="Attach file"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
          </Button>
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
      )}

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

      <AlertDialog open={confirmBlockOpen} onOpenChange={setConfirmBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {other?.full_name ?? "this user"}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will no longer be able to message you, and this conversation will be closed. You can unblock them later from settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doBlockUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Block
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDeleteChatOpen} onOpenChange={setConfirmDeleteChatOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete entire chat?</AlertDialogTitle>
            <AlertDialogDescription>
              All messages in this conversation will be permanently deleted for both participants. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDeleteChat} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report {other?.full_name ?? "user"}</DialogTitle>
            <DialogDescription>
              Tell us what's wrong. Our team reviews every report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Reason</Label>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  "Harassment or bullying",
                  "Inappropriate content",
                  "Spam or scam",
                  "Impersonation",
                  "Hate speech",
                  "Other",
                ].map((r) => (
                  <label key={r} className="flex items-center gap-2 rounded-md border p-2 text-sm cursor-pointer hover:bg-accent">
                    <input
                      type="radio"
                      name="report-reason"
                      value={r}
                      checked={reportReason === r}
                      onChange={(e) => setReportReason(e.target.value)}
                    />
                    {r}
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-details">Details (optional)</Label>
              <Textarea
                id="report-details"
                placeholder="Add any context that will help our team…"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={3}
                maxLength={1000}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button onClick={submitReport} disabled={!reportReason || reportSubmitting}>
              {reportSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function formatBytes(n?: number | null) {
  if (!n && n !== 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachmentView({ path, name, type, size, mine }: { path: string; name?: string | null; type?: string | null; size?: number | null; mine: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const isImage = (type ?? "").startsWith("image/");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.storage
        .from("mentorship-attachments")
        .createSignedUrl(path, 3600);
      if (cancelled) return;
      if (error || !data) setErr(true);
      else setUrl(data.signedUrl);
    })();
    return () => { cancelled = true; };
  }, [path]);

  if (err) {
    return <div className="text-xs italic opacity-70">Attachment unavailable</div>;
  }

  if (isImage) {
    return (
      <a href={url ?? "#"} target="_blank" rel="noreferrer" className="block mb-1 -mx-1">
        {url ? (
          <img
            src={url}
            alt={name ?? "image"}
            className="rounded-lg max-h-64 max-w-full object-cover"
          />
        ) : (
          <div className="rounded-lg bg-black/10 dark:bg-white/10 w-48 h-32 flex items-center justify-center">
            <Loader2 className="h-4 w-4 animate-spin opacity-60" />
          </div>
        )}
      </a>
    );
  }

  return (
    <a
      href={url ?? "#"}
      target="_blank"
      rel="noreferrer"
      download={name ?? undefined}
      className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-2 text-xs ${mine ? "bg-primary-foreground/15 hover:bg-primary-foreground/20" : "bg-background/60 hover:bg-background"}`}
    >
      <FileText className="h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{name ?? "Attachment"}</div>
        <div className="opacity-70">{formatBytes(size)}</div>
      </div>
      {url ? <Download className="h-4 w-4 opacity-70" /> : <Loader2 className="h-4 w-4 animate-spin opacity-60" />}
    </a>
  );
}
