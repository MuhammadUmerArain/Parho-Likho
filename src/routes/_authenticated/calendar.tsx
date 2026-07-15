import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Calendar — Parho Likho" }] }),
  component: () => <ComingSoon title="Calendar" body="Track exams, deadlines, lectures and study sessions in one place." />,
});
