import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-subscription";
import { reviewPaymentSubmission } from "@/lib/billing.functions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin-payments")({
  head: () => ({
    meta: [
      { title: "Payment Approvals — Parho Likho" },
      { name: "description", content: "Review and approve Easypaisa and JazzCash payments for Parho Likho Pro." },
      { property: "og:title", content: "Payment Approvals — Parho Likho" },
      { property: "og:description", content: "Review manual wallet payments and activate Pro access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPaymentsPage,
});

function AdminPaymentsPage() {
  const { data: isAdmin, isLoading: checkingRole } = useIsAdmin();
  const qc = useQueryClient();
  const review = useServerFn(reviewPaymentSubmission);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const { data: submissions, isLoading } = useQuery({
    queryKey: ["admin-payments"],
    enabled: !!isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_submissions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const openProof = async (path: string) => {
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 300);
    if (error || !data) return toast.error("Could not open screenshot");
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const act = async (id: string, action: "approve" | "reject") => {
    setBusy(id);
    try {
      await review({ data: { submissionId: id, action, note: notes[id] ?? "" } });
      toast.success(action === "approve" ? "Pro activated" : "Payment rejected");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  };

  if (checkingRole) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="font-display text-2xl font-semibold">Payment approvals</h1>
        <p className="mt-2 text-muted-foreground">This page is only available to administrators.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Payment approvals</h1>
        <p className="text-muted-foreground">Verify wallet transfers and activate Pro access.</p>
      </header>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (submissions ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">No payment submissions yet.</p>
      ) : (
        (submissions ?? []).map((s) => (
          <Card key={s.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="text-base">
                  {s.plan === "yearly" ? "Pro Yearly" : "Pro Monthly"} · PKR {Number(s.amount).toLocaleString()}
                </CardTitle>
                <CardDescription>
                  {s.method} · TID {s.transaction_id} · {new Date(s.created_at).toLocaleString()}
                </CardDescription>
              </div>
              <Badge variant={s.status === "approved" ? "default" : s.status === "rejected" ? "destructive" : "secondary"}>
                {s.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Sender: <span className="text-foreground">{s.sender_name}</span> · {s.sender_number}
              </p>
              {s.screenshot_path && (
                <Button variant="outline" size="sm" onClick={() => openProof(s.screenshot_path!)}>
                  View screenshot
                </Button>
              )}
              {s.status === "pending" ? (
                <div className="space-y-2">
                  <Input
                    placeholder="Note for the student (optional)"
                    value={notes[s.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [s.id]: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busy === s.id} onClick={() => act(s.id, "approve")}>
                      {busy === s.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Approve
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => act(s.id, "reject")}>
                      Reject
                    </Button>
                  </div>
                </div>
              ) : (
                s.review_note && <p className="text-sm text-muted-foreground">Note: {s.review_note}</p>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
