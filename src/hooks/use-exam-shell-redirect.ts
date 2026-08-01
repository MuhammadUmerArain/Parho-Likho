import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/**
 * Public exam pages are also reachable while signed in (old links, direct URLs).
 * Signed-in users should see them inside the app shell, so bounce them to the
 * in-app equivalent under /exam-info.
 */
export function useExamShellRedirect(examSlug?: string) {
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled || !data.session) return;
      if (examSlug) {
        navigate({ to: "/exam-info/$examSlug", params: { examSlug }, replace: true });
      } else {
        navigate({ to: "/exam-info", replace: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [examSlug, navigate]);
}
