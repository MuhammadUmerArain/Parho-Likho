import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/mentorship")({
  head: () => ({ meta: [{ title: "Mentorship — StudyForge" }] }),
  component: () => <ComingSoon title="Mentorship" body="Request a mentor, get accepted, and chat 1:1 in realtime." />,
});
