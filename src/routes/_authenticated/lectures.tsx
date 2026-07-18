import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Video, PlayCircle, ExternalLink, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SUBJECTS } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/lectures")({
  head: () => ({ meta: [{ title: "Lectures — Parho Likho" }] }),
  component: LecturesPage,
});

const ANY = "__any__";

function LecturesPage() {
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState<string>(ANY);
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`lectures-public-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "lectures" }, () => {
        qc.invalidateQueries({ queryKey: ["lectures"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);


  const { data: lectures, isLoading } = useQuery({
    queryKey: ["lectures", subject],
    queryFn: async () => {
      let query = supabase.from("lectures").select("*");
      if (subject !== ANY) query = query.eq("subject", subject);
      const { data, error } = await query.order("scheduled_at", { ascending: true, nullsFirst: false });
      if (error) throw error;
      const teacherIds = Array.from(new Set((data ?? []).map((l) => l.teacher_id)));
      const profiles = teacherIds.length
        ? (await supabase.from("profiles").select("id, full_name").in("id", teacherIds)).data ?? []
        : [];
      const nameMap = new Map(profiles.map((p) => [p.id, p.full_name]));
      return (data ?? []).map((l) => ({ ...l, teacher_name: nameMap.get(l.teacher_id) ?? null }));
    },
  });

  const now = Date.now();
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (lectures ?? []).filter((l) =>
      !n || l.title.toLowerCase().includes(n) || (l.description ?? "").toLowerCase().includes(n),
    );
  }, [lectures, q]);

  const upcoming = filtered.filter((l) => l.scheduled_at && new Date(l.scheduled_at).getTime() >= now - 60 * 60 * 1000);
  const recordings = filtered.filter((l) => l.recording_url);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Lectures</h1>
        <p className="text-sm text-muted-foreground">Join live sessions and watch recorded lectures from teachers.</p>
      </div>

      <Card>
        <CardContent className="p-4 grid gap-2 sm:grid-cols-[1fr,220px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search lectures…" className="pl-9" />
          </div>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All subjects</SelectItem>
              {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="recordings">Recordings ({recordings.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="mt-4">
          {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : <LectureList items={upcoming} mode="upcoming" empty="No upcoming lectures." />}
        </TabsContent>
        <TabsContent value="recordings" className="mt-4">
          {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : <LectureList items={recordings} mode="recorded" empty="No recordings yet." />}
        </TabsContent>
      </Tabs>
    </div>
  );
}

type LectureRow = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  scheduled_at: string | null;
  is_live: boolean;
  meeting_url: string | null;
  recording_url: string | null;
  teacher_name: string | null;
};

function LectureList({ items, mode, empty }: { items: LectureRow[]; mode: "upcoming" | "recorded"; empty: string }) {
  if (!items.length) {
    return (
      <Card className="p-10 text-center">
        <Video className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      </Card>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((l) => {
        const scheduled = l.scheduled_at ? new Date(l.scheduled_at) : null;
        const live = l.is_live || (scheduled && Math.abs(scheduled.getTime() - Date.now()) < 30 * 60 * 1000);
        return (
          <Card key={l.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{l.title}</div>
                  <div className="text-xs text-muted-foreground">by {l.teacher_name ?? "Teacher"}</div>
                </div>
                {mode === "upcoming" && live && <Badge className="bg-red-500 hover:bg-red-500 text-white">Live</Badge>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {l.subject && <Badge variant="outline">{l.subject}</Badge>}
                {scheduled && <Badge variant="secondary">{scheduled.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</Badge>}
              </div>
              {l.description && <p className="text-xs text-muted-foreground line-clamp-2">{l.description}</p>}
              <div className="pt-1">
                {mode === "upcoming" ? (
                  <Button size="sm" asChild disabled={!l.meeting_url} variant={live ? "default" : "outline"}>
                    <a href={l.meeting_url ?? "#"} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-3.5" /> {live ? "Join now" : "Meeting link"}
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" asChild variant="outline">
                    <a href={l.recording_url ?? "#"} target="_blank" rel="noreferrer">
                      <PlayCircle className="size-3.5" /> Watch recording
                    </a>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
