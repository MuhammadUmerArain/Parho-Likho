import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/mock-tests")({
  head: () => ({ meta: [{ title: "AI Mock Tests — Parho Likho" }] }),
  component: () => <ComingSoon title="AI Mock Tests" body="Generate personalized mock tests by subject, topic and difficulty. Instant grading and detailed analysis included." />,
});
