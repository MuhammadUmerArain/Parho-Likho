import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/teach/lectures")({
  head: () => ({ meta: [{ title: "My Lectures — Parho Likho" }] }),
  component: () => <ComingSoon title="My Lectures" body="Schedule live sessions or upload recordings." />,
});
