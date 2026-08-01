import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const uid = context.userId;

    // Best-effort purge of storage objects owned by the user.
    const buckets = ["avatars", "materials"];
    for (const bucket of buckets) {
      try {
        const { data: files } = await supabaseAdmin.storage.from(bucket).list(uid, {
          limit: 1000,
        });
        if (files && files.length > 0) {
          const paths = files.map((f) => `${uid}/${f.name}`);
          await supabaseAdmin.storage.from(bucket).remove(paths);
        }
      } catch {
        // ignore
      }
    }

    // Delete DB rows in FK-safe order.
    await supabaseAdmin.from("test_attempts").delete().eq("student_id", uid);
    await supabaseAdmin.from("mock_tests").delete().eq("student_id", uid);
    await supabaseAdmin.from("study_plans").delete().eq("student_id", uid);
    await supabaseAdmin.from("quiz_scores").delete().eq("user_id", uid);
    await supabaseAdmin.from("tasks").delete().eq("user_id", uid);
    await supabaseAdmin.from("calendar_events").delete().eq("user_id", uid);
    await supabaseAdmin.from("materials").delete().eq("uploader_id", uid);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);

    await supabaseAdmin.from("profiles").delete().eq("id", uid);

    // 2. Delete the auth user last.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
