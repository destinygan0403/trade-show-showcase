import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isLang, translate, type Lang } from "./i18n-dict";

export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { email: string; password: string; first_name: string; last_name: string; currency?: string }) => {
    if (!input?.email || !input?.password) throw new Error("Email and password required");
    if (input.password.length < 8) throw new Error("Password must be at least 8 characters");
    return { ...input, currency: input.currency === "EUR" ? "EUR" : "USD" };
  })
  .handler(async ({ data, context }) => {
    // Verify caller is admin (via user-scoped supabase client, respects RLS)
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr) throw new Error(roleErr.message);
    if (!isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const display_name = `${data.first_name} ${data.last_name}`.trim() || data.email.split("@")[0];

    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { display_name, first_name: data.first_name, last_name: data.last_name },
    });
    if (error) throw new Error(error.message);

    // Ensure profile display_name reflects provided name (handle_new_user trigger uses metadata fallback)
    if (created?.user?.id) {
      await supabaseAdmin.from("profiles").update({ display_name, verified: true, currency: data.currency }).eq("id", created.user.id);
    }

    return { ok: true, id: created?.user?.id ?? null };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("User id required");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr) throw new Error(roleErr.message);
    if (!isAdmin) throw new Error("Forbidden");
    if (data.id === context.userId) throw new Error("You cannot delete your own account");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSettleTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; approve: boolean; note?: string }) => {
    if (!input?.id) throw new Error("Transaction id required");
    return { id: input.id, approve: !!input.approve, note: input.note };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr) throw new Error(roleErr.message);
    if (!isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: tx, error: txErr } = await supabaseAdmin
      .from("transactions")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (txErr) throw new Error(txErr.message);
    if (!tx) throw new Error("Transaction introuvable");
    if (tx.status !== "pending") throw new Error("Transaction déjà traitée");

    const amount = Number(tx.amount);
    const currency = tx.currency ?? "USD";
    const isDeposit = tx.kind === "deposit";
    const status = data.approve ? "approved" : "rejected";

    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("email,display_name,balance,language")
      .eq("id", tx.user_id)
      .maybeSingle();

    let newBalance = Number(prof?.balance ?? 0);

    if (data.approve) {
      const delta = isDeposit ? amount : -amount;
      const { data: rpcBal, error: balErr } = await supabaseAdmin.rpc("apply_balance_only", {
        _user_id: tx.user_id,
        _delta: delta,
      });
      if (balErr) throw new Error(balErr.message);
      newBalance = Number(rpcBal ?? newBalance + delta);
    }

    const { error: upErr } = await supabaseAdmin
      .from("transactions")
      .update({ status, admin_note: data.note ?? null, processed_at: new Date().toISOString() })
      .eq("id", tx.id);
    if (upErr) throw new Error(upErr.message);

    const lang: Lang = isLang(prof?.language) ? prof.language : "en";
    await supabaseAdmin.from("notifications").insert({
      user_id: tx.user_id,
      title: translate(lang, `srv.${isDeposit ? "dep" : "wd"}${data.approve ? "Completed" : "Declined"}.title`),
      body: translate(lang, `srv.${isDeposit ? "dep" : "wd"}${data.approve ? "Completed" : "Declined"}.body`, {
        amount: `${amount.toFixed(2)} ${currency}`,
      }),
    });

    const { sendTransactionalEmail, getMailConfig, formatInTz, transactionMail } = await import("./email.server");
    const mailCfg = await getMailConfig();
    await sendTransactionalEmail({
      to: prof?.email ?? undefined, adminEmail: mailCfg.email,
      ...transactionMail({ language: lang, kind: isDeposit ? 'deposit' : 'withdrawal', status: data.approve ? 'approved' : 'rejected',
        name: prof?.display_name, amount, currency, method: tx.method, destination: tx.destination,
        card: tx.card_last4, reference: tx.id, date: formatInTz(mailCfg.timezone),
        ...(data.approve ? { balance: newBalance } : {}) }),
    });

    return { ok: true, status };
  });
