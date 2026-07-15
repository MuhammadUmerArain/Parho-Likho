import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/teach/courses")({
  head: () => ({ meta: [{ title: "My Courses — Parho Likho" }] }),
  component: () => <ComingSoon title="My Courses" body="Create structured courses, add modules and lessons, publish when ready." />,
});
