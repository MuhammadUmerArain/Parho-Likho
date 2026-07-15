import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/lectures")({
  head: () => ({ meta: [{ title: "Lectures — Parho Likho" }] }),
  component: () => <ComingSoon title="Lectures" body="Join scheduled live lectures or watch recordings uploaded by teachers." />,
});
