import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/study-plan")({
  head: () => ({ meta: [{ title: "Study Plan — Parho Likho" }] }),
  component: () => <ComingSoon title="AI Study Plan" body="A weekly plan generated from your recent performance and target exam — synced to your calendar." />,
});
