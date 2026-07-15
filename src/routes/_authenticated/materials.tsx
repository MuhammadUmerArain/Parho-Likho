import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/coming-soon";
export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({ meta: [{ title: "Study Materials — Parho Likho" }] }),
  component: () => <ComingSoon title="Study Materials" body="Upload and browse past papers, notes and guides. Search, filter by subject, and download for offline reference." />,
});
