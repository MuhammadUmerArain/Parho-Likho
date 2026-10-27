import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Video, PlayCircle, Sparkles, Loader2, Youtube, ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { youtubeEmbedUrl, youtubeSearchUrl } from "@/lib/youtube";
import { toast } from "sonner";
import { LectureNotesMaker } from "@/components/lecture-notes-maker";
import {
  getRecommendedLectures,
  type LectureRecommendations,
  type VideoSuggestion,
} from "@/lib/lectures.functions";

export const Route = createFileRoute("/_authenticated/lectures")({
  head: () => ({
    meta: [
      { title: "Recommended Lectures — Parho Likho" },
      {
        name: "description",
        content:
          "AI-picked video lectures targeting the exact topics you got wrong in your mock tests.",
      },
      { property: "og:title", content: "Recommended Lectures — Parho Likho" },
      {
        property: "og:description",
        content: "Personalised video lectures based on your mock test weaknesses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LecturesPage,
});

function LecturesPage() {
  const run = useServerFn(getRecommendedLectures);
  const [data, setData] = useState<LectureRecommendations | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<VideoSuggestion | null>(null);
  const embedUrl = selectedVideo?.videoId ? youtubeEmbedUrl(selectedVideo.videoId) : null;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = (await run({ data: {} })) as LectureRecommendations;
      setData(result);
      if (result.hasData && !result.topics.length) {
        toast.message("No weak topics found — great work!");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load recommendations");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Recommended Lectures</h1>
        <p className="text-sm text-muted-foreground">
          Video lectures picked for the topics you struggled with in your AI mock tests.
        </p>
      </div>

      <section className="border-b pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              Personalise my lectures
            </CardTitle>
            <p className="mt-2 text-sm text-muted-foreground">YouTube lectures for your weakest topics.</p>
          </div>
          <Button onClick={handleGenerate} disabled={loading} className="w-full sm:w-auto">
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Analysing…
              </>
            ) : data ? (
              "Refresh"
            ) : (
              "Find my lectures"
            )}
          </Button>
        </div>
        {data?.summary && (
          <p className="mt-4 text-sm text-muted-foreground">{data.summary}</p>
        )}
      </section>

      {data && !data.hasData && (
        <div className="py-10 text-center">
          <Video className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            No mock test attempts yet.
          </p>
          <Button asChild variant="outline" size="sm" className="mx-auto mt-4">
            <Link to="/mock-tests">Take a mock test</Link>
          </Button>
        </div>
      )}

      {!data && !loading && (
        <div className="py-10 text-center">
          <PlayCircle className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Tap “Find my lectures” to get videos matched to your weaknesses.
          </p>
        </div>
      )}

      <div className="grid gap-4">
        {data?.topics.map((t) => (
          <section key={`${t.subject}-${t.topic}`} className="space-y-3 border-b py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{t.topic}</span>
                <Badge variant="outline">{t.subject}</Badge>
                <Badge
                  variant={t.priority === "high" ? "destructive" : t.priority === "medium" ? "default" : "secondary"}
                >
                  {t.priority} priority
                </Badge>
              </div>
              {t.reason && <p className="text-xs text-muted-foreground">{t.reason}</p>}
              {t.videoError && <p role="status" className="text-sm text-muted-foreground">{t.videoError}</p>}
              {!t.videos.length && !t.videoError && <p className="text-sm text-muted-foreground">No matching videos found for this topic.</p>}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {t.videos.map((v) => (
                  <Card key={v.videoId ?? v.title} className="overflow-hidden">
                    <CardContent className="flex h-full flex-col gap-3 p-4">
                      <Youtube className="size-5 text-primary" />
                      <h3 className="break-words text-sm font-medium leading-6">{v.title}</h3>
                      <p className="text-xs text-muted-foreground">{v.channel}</p>
                      <Button className="mt-auto w-full" variant="outline" onClick={() => setSelectedVideo(v)} disabled={!v.videoId}>
                        <PlayCircle className="size-4" /> Watch lecture
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Button asChild variant="ghost" size="sm">
                <a href={youtubeSearchUrl(t.searchQuery ?? `${t.subject} ${t.topic} lecture`)} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" /> More on YouTube
                </a>
              </Button>
          </section>
        ))}
      </div>
      <LectureNotesMaker />
      <Dialog open={Boolean(selectedVideo)} onOpenChange={(open) => { if (!open) setSelectedVideo(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-4xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader className="pr-6">
            <DialogTitle className="break-words leading-6">{selectedVideo?.title}</DialogTitle>
            <DialogDescription>{selectedVideo?.channel}</DialogDescription>
          </DialogHeader>
          {embedUrl && <iframe
            key={embedUrl}
            src={embedUrl}
            title={selectedVideo?.title ?? "YouTube lecture"}
            className="aspect-video w-full rounded-md border-0 bg-muted"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />}
          {selectedVideo?.videoId && <Button asChild variant="outline" className="justify-self-start">
            <a href={`https://www.youtube.com/watch?v=${selectedVideo.videoId}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" /> Open on YouTube
            </a>
          </Button>}
          {selectedVideo && <LectureNotesMaker key={selectedVideo.videoId ?? selectedVideo.title} lectureTitle={selectedVideo.title} videoId={selectedVideo.videoId} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
