import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { NOTIFY_KEYS, notifyWithDefaults, type NotifyKind, type NotifySettings } from "@/lib/notify-settings";

/* Who emails come from, as the Settings page keeps them, and who on the
   team hears about the waitlist, as the Applications page's "Email
   settings" keeps them (lib/notify-settings.ts). Kept apart so the team's
   addresses stay private:

   - `email_sender`: the name and address emails come from, and where
     replies go. Readable by the website too, which sends the newsletter's
     welcome email (its lib/mailgun.js).
   - `notify_waitlist` / `notify_tours`: each page's emails and team
     addresses. Only admins can read them (supabase/notify-settings.sql).
   - `email_team`: where the Settings page used to keep the waitlist's
     team addresses. Still read, until the Applications page's are saved.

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

/* A page's saved email settings, as they are (for its panel). */
export async function readNotifySettings(kind: NotifyKind): Promise<NotifySettings> {
  const { data, error } = await createServiceClient()
    .from("settings")
    .select("value")
    .eq("key", NOTIFY_KEYS[kind])
    .maybeSingle();
  if (error) throw error;
  return notifyWithDefaults(data?.value);
}

/* Who on the team hears about the waitlist when no one's been added on
   the Applications page: the Settings page's old list, else the server's. */
export async function waitlistTeamFallback(): Promise<string[]> {
  let old: string[] = [];
  try {
    old = (await readEmailSettings()).notify;
  } catch (err) {
    console.error("[waitlistTeamFallback]", (err as Error).message);
  }
  return old.length ? old : listOf(process.env.WAITLIST_NOTIFY_EMAIL);
}

/* What sending uses for a page: its settings, with the waitlist's team
   falling back as above. Never fails: if they can't be read, the defaults
   (both emails on) and the fallback are used. */
export async function notifySettings(kind: NotifyKind): Promise<NotifySettings> {
  let saved = notifyWithDefaults(null);
  try {
    saved = await readNotifySettings(kind);
  } catch (err) {
    console.error("[notifySettings]", (err as Error).message);
  }
  if (!saved.emails.length && kind === "waitlist") return { ...saved, emails: await waitlistTeamFallback() };
  return saved;
}

/* What sending uses: the saved settings, else the server's. Never fails:
   if the settings can't be read, the server's are used. `notify`: the
   waitlist's team (interview and acceptance notices). */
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
    notify: (await notifySettings("waitlist")).emails,
  };
}
