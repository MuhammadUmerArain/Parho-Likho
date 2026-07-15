import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/analysis")({
  head: () => ({ meta: [{ title: "Analysis — Parho Likho" }] }),
  component: () => <ComingSoon title="Performance Analysis" body="AI-driven insights across your mock tests — per-topic mastery, trends and improvement recommendations." />,
});
