import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-auth";
import { useSubscription, useMyPaymentSubmissions } from "@/hooks/use-subscription";
import { PLANS, PRO_FEATURES, PAYMENT_ACCOUNTS, FREE_MOCK_TEST_LIMIT, type PlanId } from "@/lib/billing";
import { notifyAdminOfPayment } from "@/lib/billing.functions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Check, Copy, Crown, Loader2, Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({
    meta: [
      { title: "Pro Subscription — Parho Likho" },
      { name: "description", content: "Upgrade to Parho Likho Pro with Easypaisa and unlock unlimited AI mock tests." },
      { property: "og:title", content: "Pro Subscription — Parho Likho" },
      { property: "og:description", content: "Upgrade to Parho Likho Pro with Easypaisa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BillingPage,
});

function BillingPage() {
  const { data: user } = useCurrentUser();
  const { data: sub } = useSubscription();
  const { data: submissions } = useMyPaymentSubmissions();
  const qc = useQueryClient();

  const [plan, setPlan] = useState<PlanId>("monthly");
  const [method, setMethod] = useState(PAYMENT_ACCOUNTS[0].method);
  const [senderName, setSenderName] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [txnId, setTxnId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const pending = (submissions ?? []).find((s) => s.status === "pending");

  const copy = (text: string) => {
    void navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (senderName.trim().length < 2) return toast.error("Enter the name on your wallet account");
    if (senderNumber.trim().length < 10) return toast.error("Enter the mobile number you paid from");
    if (txnId.trim().length < 4) return toast.error("Enter the transaction ID (TID) from your receipt");

    setSaving(true);
    try {
      let screenshotPath: string | null = null;
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error("Screenshot must be under 5MB");
        const ext = file.name.split(".").pop() ?? "png";
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("payment-proofs").upload(path, file);
        if (upErr) throw upErr;
        screenshotPath = path;
      }

      const { data: inserted, error } = await supabase.from("payment_submissions").insert({
        user_id: user.id,
        plan,
        method,
        amount: PLANS[plan].price,
        sender_name: senderName.trim(),
        sender_number: senderNumber.trim(),
        transaction_id: txnId.trim(),
        screenshot_path: screenshotPath,
      }).select("id").single();
      if (error) throw error;
      notifyAdminOfPayment({ data: { submissionId: inserted.id } }).catch((e) =>
        console.error("Admin email failed", e),
      );

      toast.success("Payment submitted — we'll verify it shortly");
      setSenderName(""); setSenderNumber(""); setTxnId(""); setFile(null);
      qc.invalidateQueries({ queryKey: ["my-payments"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit payment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Parho Likho Pro</h1>
        <p className="text-muted-foreground">
          Pay with Easypaisa, send us the receipt, and we activate your Pro access.
        </p>
      </header>

      {sub?.isPro && sub.subscription && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="flex flex-row items-center gap-3">
            <Crown className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-base">Pro is active</CardTitle>
              <CardDescription>
                {PLANS[sub.subscription.plan as PlanId].name} · valid until{" "}
                {new Date(sub.subscription.expires_at).toLocaleDateString()}
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Choose a plan</CardTitle>
          <CardDescription>Free accounts get {FREE_MOCK_TEST_LIMIT} AI mock tests in total.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.values(PLANS)).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlan(p.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${plan === p.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{p.name}</span>
                  {p.discountPct && <Badge variant="secondary">{p.discountPct}% off</Badge>}
                  {p.id === "yearly" && !p.discountPct && <Badge variant="secondary">Best value</Badge>}
                </div>
                <p className="mt-2 text-2xl font-semibold">
                  PKR {p.price.toLocaleString()}
                  {p.originalPrice && (
                    <span className="ml-2 align-middle text-sm font-normal text-muted-foreground line-through">
                      PKR {p.originalPrice.toLocaleString()}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{p.period} · {p.note}</p>
              </button>
            ))}
          </div>
          <Separator />
          <ul className="grid gap-2 sm:grid-cols-2">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 1 — Send PKR {PLANS[plan].price.toLocaleString()}</CardTitle>
          <CardDescription>Transfer to one of these accounts from your wallet app.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {PAYMENT_ACCOUNTS.map((a) => (
            <div key={a.method} className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="font-medium">{a.method}</p>
                <p className="text-sm text-muted-foreground">{a.accountName} · {a.accountNumber}</p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => copy(a.accountNumber)}>
                <Copy className="mr-1.5 h-4 w-4" />Copy
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Step 2 — Send us the receipt</CardTitle>
          <CardDescription>
            {pending
              ? "You already have a payment waiting for review. We'll notify you once it's verified."
              : "We usually verify payments within a few hours."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="method">Paid with</Label>
                <select
                  id="method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {PAYMENT_ACCOUNTS.map((a) => <option key={a.method} value={a.method}>{a.method}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="txn">Transaction ID (TID)</Label>
                <Input id="txn" value={txnId} onChange={(e) => setTxnId(e.target.value)} placeholder="e.g. 1234567890" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sname">Your account name</Label>
                <Input id="sname" value={senderName} onChange={(e) => setSenderName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="snum">Your mobile number</Label>
                <Input id="snum" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} placeholder="03XXXXXXXXX" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="shot">Payment screenshot (optional but faster)</Label>
              <Input id="shot" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
            <Button type="submit" disabled={saving || !!pending}>
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Submitting…</> : <><Upload className="mr-2 h-4 w-4" />Submit payment</>}
            </Button>
          </form>
        </CardContent>
      </Card>

      {submissions && submissions.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Your payments</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {submissions.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <p className="font-medium">{PLANS[s.plan as PlanId].name} · PKR {Number(s.amount).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.method} · TID {s.transaction_id} · {new Date(s.created_at).toLocaleDateString()}
                  </p>
                  {s.review_note && <p className="mt-1 text-xs text-muted-foreground">Note: {s.review_note}</p>}
                </div>
                <Badge variant={s.status === "approved" ? "default" : s.status === "rejected" ? "destructive" : "secondary"}>
                  {s.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
