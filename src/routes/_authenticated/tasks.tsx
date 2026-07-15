import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "Tasks — Parho Likho" }] }),
  component: () => <ComingSoon title="Tasks" body="A simple queue of study tasks and reminders." />,
});
