import { Link } from "@tanstack/react-router";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function ExamPageNav({ backTo }: { backTo?: "exams" }) {
  const { data: user } = useCurrentUser();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {backTo === "exams" ? (
        <Link
          to="/exams"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All exams
        </Link>
      ) : (
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Home
        </Link>
      )}

      {user ? (
        <Button asChild variant="outline" size="sm">
          <Link to="/dashboard">
            <LayoutDashboard className="size-4" /> Back to dashboard
          </Link>
        </Button>
      ) : (
        <Button asChild size="sm">
          <Link to="/auth">Sign in</Link>
        </Button>
      )}
    </div>
  );
}
