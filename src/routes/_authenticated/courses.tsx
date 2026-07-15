import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/courses")({
  head: () => ({ meta: [{ title: "Courses — Parho Likho" }] }),
  component: () => <ComingSoon title="Courses" body="Structured teacher-created courses with modules and lessons. Enroll and track your progress." />,
});
