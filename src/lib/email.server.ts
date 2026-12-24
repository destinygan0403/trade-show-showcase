// Server-only email helper. Loaded lazily inside server-function handlers.
// The app runtime cannot open raw SMTP sockets, so sending is delegated to the
// `send-mail` backend function which talks to Hostinger SMTP.


import { renderHtml, renderText, type MailPayload } from './email-content';
export { transactionMail, positionMail } from './email-content';

/** Format a date in the timezone configured in the admin panel. */
export function formatInTz(timeZone: string | null | undefined, date?: Date | string | number) {
  const tz = timeZone && timeZone.trim() ? timeZone : "UTC";
  const d = date === undefined ? new Date() : new Date(date);
  let formatted: string;
  try {
    formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return formatInTz("UTC", d);
  }
  return formatted;
}

/** Backwards-compatible UTC formatter. */
export function formatUtc(date?: Date | string | number) {
  return formatInTz("UTC", date);
}



/**
 * Send a transactional email ONLY to the admin notification address
 * configured in `app_settings.notification_email`. Users never receive mail.
 */
export async function sendTransactionalEmail(opts: {
  to?: string;
  subject: string;
  payload: MailPayload;
  adminEmail?: string | null;
}) {
  try {
    const recipient = opts.adminEmail;
    if (!recipient) {
      console.warn("[email] no admin notification email configured — skipping send");
      return;
    }
    const url = `${process.env.SUPABASE_URL}/functions/v1/send-mail`;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        to: recipient,
        subject: opts.subject,
        html: renderHtml(opts.payload),
        text: renderText(opts.payload),
      }),
    });
    if (!res.ok) console.error("[email] relay error:", res.status, await res.text());
  } catch (err) {
    // Never let email failure break the underlying business flow.
    console.error("[email] send failed:", err);
  }

}


export async function getMailConfig(): Promise<{ email: string | null; timezone: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("app_settings")
    .select("notification_email, timezone")
    .eq("id", 1)
    .maybeSingle();
  return {
    email: (data?.notification_email as string | null) ?? null,
    timezone: (data?.timezone as string | null) ?? "UTC",
  };
}

export async function getAdminNotificationEmail(): Promise<string | null> {
  return (await getMailConfig()).email;
}
