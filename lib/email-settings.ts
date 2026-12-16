import "server-only";
import { createServiceClient } from "@/lib/supabase/service";

/* Who emails come from, and who on the team hears about the waitlist, as
   the Settings page keeps them. Two settings, so the team's addresses
   stay private:

   - `email_sender`: the name and address emails come from, and where
     replies go. Readable by the website too, which sends the newsletter's
     welcome email (its lib/mailgun.js).
   - `email_team`: the team's addresses for waitlist notices. Only admins
     can read it (supabase/email-settings.sql).

   Anything left blank falls back to the server's own settings
   (MAILGUN_FROM_EMAIL, MAILGUN_REPLY_TO, WAITLIST_NOTIFY_EMAIL). The
   Mailgun key and domain stay server settings only. */

export type EmailSender = { fromName: string; fromEmail: string; replyTo: string };
export type EmailTeam = { notify: string[] };
export type EmailSettings = EmailSender & EmailTeam;

export const SENDER_KEY = "email_sender";
export const TEAM_KEY = "email_team";

export const BLANK_EMAIL_SETTINGS: EmailSettings = { fromName: "", fromEmail: "", replyTo: "", notify: [] };

// The saved settings as they are (blank where nothing's saved), for the Settings page.
export async function readEmailSettings(): Promise<EmailSettings> {
  const { data, error } = await createServiceClient()
    .from("settings")
    .select("key, value")
    .in("key", [SENDER_KEY, TEAM_KEY]);
  if (error) throw error;
  const of = (key: string) => (data?.find((r) => r.key === key)?.value ?? {}) as Partial<EmailSettings>;
  const sender = of(SENDER_KEY);
  const team = of(TEAM_KEY);
  return {
    fromName: sender.fromName ?? "",
    fromEmail: sender.fromEmail ?? "",
    replyTo: sender.replyTo ?? "",
    notify: Array.isArray(team.notify) ? team.notify : [],
  };
}

// The env's comma-separated list, as addresses.
const listOf = (value?: string) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/* What sending uses: the saved settings, else the server's. Never fails:
   if the settings can't be read, the server's are used. */
export async function emailSettings(): Promise<{ from: string; replyTo: string; notify: string[] }> {
  let saved = BLANK_EMAIL_SETTINGS;
  try {
    saved = await readEmailSettings();
  } catch (err) {
    console.error("[emailSettings]", (err as Error).message);
  }
  const domain = process.env.MAILGUN_DOMAIN;
  const from = saved.fromEmail
    ? saved.fromName
      ? `${saved.fromName} <${saved.fromEmail}>`
      : saved.fromEmail
    : process.env.MAILGUN_FROM_EMAIL || `Volley <noreply@${domain}>`;
  return {
    from,
    replyTo: saved.replyTo || process.env.MAILGUN_REPLY_TO || "",
    notify: saved.notify.length ? saved.notify : listOf(process.env.WAITLIST_NOTIFY_EMAIL),
  };
}
