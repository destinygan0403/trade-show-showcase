import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isLang, translate, type Lang } from "./i18n-dict";

type Method = "bank_transfer" | "card" | "btc" | "usdt" | "giftcard";
type Kind = "deposit" | "withdrawal";

export const submitTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {
    kind: Kind;
    method: Method;
    amount: number;
    reference?: string;
    destination?: string;
    card_last4?: string;
  }) => {
    if (!input?.kind || !input?.method) throw new Error("Missing kind/method");
    const amt = Number(input.amount);
    if (!Number.isFinite(amt) || amt <= 0) throw new Error("Invalid amount");
    return { ...input, amount: amt };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const { data: prof, error: pErr } = await supabaseAdmin
      .from("profiles")
      .select("balance,currency,verified,language")
      .eq("id", userId)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (!prof) throw new Error("Profile not found");
    const lang: Lang = isLang(prof.language) ? prof.language : "en";
    if (!prof.verified) throw new Error(translate(lang, "srv.unverified"));


    const balance = Number(prof.balance);
    const currency = prof.currency ?? "USD";
    const delta = data.kind === "deposit" ? data.amount : -data.amount;

    const { data: profFull } = await supabaseAdmin
      .from("profiles")
      .select("email,display_name")
      .eq("id", userId)
      .maybeSingle();
    const { sendTransactionalEmail, getMailConfig, formatInTz, transactionMail } = await import("./email.server");
    const mailCfg = await getMailConfig();
    const adminEmail = mailCfg.email;


    if (data.kind === "withdrawal" && data.amount > balance) {
      await supabaseAdmin.from("transactions").insert({
        user_id: userId,
        kind: data.kind,
        method: data.method,
        amount: data.amount,
        currency,
        reference: data.reference ?? null,
        destination: data.destination ?? null,
        card_last4: data.card_last4 ?? null,
        status: "rejected",
        admin_note: "Insufficient funds",
        processed_at: new Date().toISOString(),
      });
      await supabaseAdmin.from("notifications").insert({
        user_id: userId,
        title: translate(lang, "srv.wdRefused.title"),
        body: translate(lang, "srv.wdRefused.body", { amount: `${data.amount.toFixed(2)} ${currency}` }),
      });
      if (profFull?.email) {
        await sendTransactionalEmail({
          to: profFull.email, adminEmail,
          ...transactionMail({ language: lang, kind: 'withdrawal', status: 'insufficient', name: profFull.display_name,
            amount: data.amount, currency, method: data.method, destination: data.destination, balance }),
        });
      }
      throw new Error(translate(lang, "srv.insufficientFunds"));
    }

    const isDeposit = data.kind === "deposit";

    const { data: inserted, error: txErr } = await supabaseAdmin
      .from("transactions")
      .insert({
        user_id: userId,
        kind: data.kind,
        method: data.method,
        amount: data.amount,
        currency,
        reference: data.reference ?? null,
        destination: data.destination ?? null,
        card_last4: data.card_last4 ?? null,
        status: isDeposit ? "approved" : "pending",
        processed_at: isDeposit ? new Date().toISOString() : null,
      })
      .select("id")
      .maybeSingle();
    if (txErr) throw new Error(txErr.message);

    // Withdrawals are settled later; balance is untouched until then.
    const newBalance = isDeposit ? balance + delta : balance;
    if (isDeposit) {
      const { error: upErr } = await supabaseAdmin
        .from("profiles")
        .update({ balance: newBalance })
        .eq("id", userId);
      if (upErr) throw new Error(upErr.message);
    }


    await supabaseAdmin.from("notifications").insert({
      user_id: userId,
      title: translate(lang, isDeposit ? "srv.depConfirmed.title" : "srv.wdSubmitted.title"),
      body: translate(lang, isDeposit ? "srv.depConfirmed.body" : "srv.wdSubmitted.body", {
        amount: `${data.amount.toFixed(2)} ${currency}`,
      }),
    });

    if (profFull?.email) {
      await sendTransactionalEmail({
        to: profFull.email, adminEmail,
        ...transactionMail({ language: lang, kind: data.kind, status: isDeposit ? 'confirmed' : 'pending',
          name: profFull.display_name, amount: data.amount, currency, method: data.method,
          destination: data.destination, card: data.card_last4, reference: inserted?.id, userReference: data.reference,
          date: formatInTz(mailCfg.timezone), ...(isDeposit ? { balance: newBalance } : {}) }),
      });
    }

    return { ok: true, new_balance: newBalance };
  });

