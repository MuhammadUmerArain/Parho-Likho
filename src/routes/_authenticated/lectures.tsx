import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Video, PlayCircle, Sparkles, Loader2, Youtube } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  getRecommendedLectures,
  type LectureRecommendations,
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

const youtubeSearch = (q: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

function LecturesPage() {
  const run = useServerFn(getRecommendedLectures);
  const [data, setData] = useState<LectureRecommendations | null>(null);
  const [loading, setLoading] = useState(false);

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

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              Personalise my lectures
            </CardTitle>
            <CardDescription>
              We scan your recent mock tests, find your weak topics, and suggest the best videos.
            </CardDescription>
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
        </CardHeader>
        {data?.summary && (
          <CardContent>
            <p className="rounded-md bg-muted p-4 text-sm">{data.summary}</p>
          </CardContent>
        )}
      </Card>

      {data && !data.hasData && (
        <Card className="p-10 text-center">
          <Video className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            No mock test attempts yet.
          </p>
          <Button asChild variant="outline" size="sm" className="mx-auto mt-4">
            <Link to="/mock-tests">Take a mock test</Link>
          </Button>
        </Card>
      )}

      {!data && !loading && (
        <Card className="p-10 text-center">
          <PlayCircle className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            Tap “Find my lectures” to get videos matched to your weaknesses.
          </p>
        </Card>
      )}

      <div className="grid gap-4">
        {data?.topics.map((t) => (
          <Card key={`${t.subject}-${t.topic}`}>
            <CardContent className="space-y-3 p-4">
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
              <div className="grid gap-2">
                {t.videos.map((v) => (
                  <a
                    key={v.title}
                    href={youtubeSearch(v.query)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-3 rounded-md border p-3 transition-colors hover:bg-accent"
                  >
                    <Youtube className="mt-0.5 size-4 shrink-0 text-red-600" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{v.title}</span>
                      <span className="block text-xs text-muted-foreground">{v.channel}</span>
                    </span>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
