import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ReviewInput = z.object({
  submissionId: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
  note: z.string().max(500).optional().default(""),
});

export const reviewPaymentSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => ReviewInput.parse(data))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError) throw new Error(roleError.message);
    if (!isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: submission, error: subError } = await supabaseAdmin
      .from("payment_submissions")
      .select("*")
      .eq("id", data.submissionId)
      .maybeSingle();
    if (subError) throw new Error(subError.message);
    if (!submission) throw new Error("Submission not found");
    if (submission.status !== "pending") throw new Error("This payment was already reviewed");

    if (data.action === "reject") {
      const { error } = await supabaseAdmin
        .from("payment_submissions")
        .update({
          status: "rejected",
          review_note: data.note || null,
          reviewed_at: new Date().toISOString(),
          reviewed_by: context.userId,
        })
        .eq("id", submission.id);
      if (error) throw new Error(error.message);

      await supabaseAdmin.from("notifications").insert({
        user_id: submission.user_id,
        title: "Payment could not be verified",
        body: data.note || "We could not verify your payment. Please check the details and submit again.",
        kind: "billing",
        link: "/billing",
      });
      return { ok: true, status: "rejected" as const };
    }

    // Approve: extend from the later of now or the current expiry.
    const months = submission.plan === "yearly" ? 12 : 1;
    const { data: existing } = await supabaseAdmin
      .from("subscriptions")
      .select("id, expires_at")
      .eq("user_id", submission.user_id)
      .eq("status", "active")
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const base =
      existing && new Date(existing.expires_at) > new Date() ? new Date(existing.expires_at) : new Date();
    const expiresAt = new Date(base);
    expiresAt.setMonth(expiresAt.getMonth() + months);

    if (existing) {
      const { error } = await supabaseAdmin
        .from("subscriptions")
        .update({ plan: submission.plan, status: "active", expires_at: expiresAt.toISOString() })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("subscriptions").insert({
        user_id: submission.user_id,
        plan: submission.plan,
        status: "active",
        expires_at: expiresAt.toISOString(),
      });
      if (error) throw new Error(error.message);
    }

    const { error: updError } = await supabaseAdmin
      .from("payment_submissions")
      .update({
        status: "approved",
        review_note: data.note || null,
        reviewed_at: new Date().toISOString(),
        reviewed_by: context.userId,
      })
      .eq("id", submission.id);
    if (updError) throw new Error(updError.message);

    await supabaseAdmin.from("notifications").insert({
      user_id: submission.user_id,
      title: "Pro activated",
      body: `Your ${submission.plan === "yearly" ? "yearly" : "monthly"} Pro access is active until ${expiresAt.toLocaleDateString()}.`,
      kind: "billing",
      link: "/billing",
    });

    return { ok: true, status: "approved" as const, expiresAt: expiresAt.toISOString() };
  });

const ADMIN_NOTIFY_EMAIL = "m.umer.personal@gmail.com";

export const notifyAdminOfPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ submissionId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: s, error } = await context.supabase
      .from("payment_submissions")
      .select("*")
      .eq("id", data.submissionId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error || !s) throw new Error("Submission not found");

    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY is not configured");
    const email = (context.claims as { email?: string })?.email ?? "unknown";
    const esc = (v: unknown) => String(v ?? "").replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const html = `<h2>New Easypaisa payment</h2>
<p><b>Student:</b> ${esc(email)}</p>
<p><b>Plan:</b> ${esc(s.plan)} — PKR ${esc(s.amount)}</p>
<p><b>TID:</b> ${esc(s.transaction_id)}</p>
<p><b>Sender:</b> ${esc(s.sender_name)} (${esc(s.sender_number)})</p>
<p><a href="https://parholikho.lovable.app/admin-payments">Review in Admin Payments</a></p>`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Parho Likho <onboarding@resend.dev>",
        to: [ADMIN_NOTIFY_EMAIL],
        subject: `New payment: PKR ${s.amount} (${s.plan})`,
        html,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Resend failed [${res.status}]: ${body}`);
      throw new Error(`Email failed [${res.status}]`);
    }
    return { ok: true };
  });
