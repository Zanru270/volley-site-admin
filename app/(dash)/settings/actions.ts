"use server";

import { requireAdmin } from "@/lib/auth";
import { getSetting, putSetting } from "@/lib/settings";
import { revalidateSite } from "@/lib/revalidate";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { failed, type Result } from "@/lib/result";
import { SENDER_KEY, type EmailSender } from "@/lib/email-settings";
import { SITE_SETTINGS_KEY, withSiteDefaults, type SiteSettings } from "@/lib/site-settings";
import { mailConfigured, sendMail } from "@/lib/app/mailgun";
import { testEmail } from "@/lib/app/emails";

const EMAIL = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

export type SettingsValue = { email: EmailSender; site: SiteSettings };

/* Saves the Settings page: who emails come from and where replies go
   (lib/email-settings.ts), and the website's own settings
   (lib/site-settings.ts), then tells the website. Both are read by the
   website too. */
export async function saveSettings({ email, site }: SettingsValue): Promise<Result> {
  const fromName = email.fromName.trim().replace(/[<>"]/g, "");
  const fromEmail = email.fromEmail.trim();
  const replyTo = email.replyTo.trim();
  if (fromEmail && !EMAIL.test(fromEmail)) return { ok: false, message: "Check the From address: it isn't an email address." };
  if (fromName && !fromEmail) return { ok: false, message: "Add the From address to go with the name." };
  if (replyTo && !EMAIL.test(replyTo)) return { ok: false, message: "Check the Reply-to address: it isn't an email address." };

  const digits = site.whatsappNumber.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 13)
    return { ok: false, message: "Check the WhatsApp number: it should look like 076 609 2426." };
  const instagram = site.instagram.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
  if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram))
    return { ok: false, message: "Check the Instagram handle: letters, numbers, dots and underscores only." };

  const clean = (s: string, max: number) => s.trim().slice(0, max);
  const value: SiteSettings = {
    whatsappNumber: clean(site.whatsappNumber, 30),
    whatsappName: clean(site.whatsappName, 40),
    instagram,
    description: clean(site.description, 300),
    shareImage: clean(site.shareImage, 500),
    toursPaused: !!site.toursPaused,
    toursMessage: clean(site.toursMessage, 400),
    applicationsPaused: !!site.applicationsPaused,
    applicationsMessage: clean(site.applicationsMessage, 400),
  };
  try {
    const { supabase } = await requireAdmin();
    await putSetting(supabase, SENDER_KEY, { fromName, fromEmail, replyTo });
    await putSetting(supabase, SITE_SETTINGS_KEY, value);
  } catch (err) {
    return failed(err);
  }
  const live = await revalidateSite(CACHE_TAGS.SITE);
  return {
    ok: true,
    message: live
      ? "Saved. It's live on the site, and emails use these from now on."
      : "Saved. The site couldn't be told right away, so it may take up to an hour to show.",
  };
}

/* A pause button on the Settings page: pauses or opens tour bookings or
   applications straight away, without the save bar. Only that switch
   (and, when pausing, the message shown) changes; the rest of the saved
   settings stay as they are. */
export async function setPaused(which: "tours" | "applications", paused: boolean, message: string): Promise<Result> {
  if (which !== "tours" && which !== "applications") return { ok: false, message: "Unknown form." };
  try {
    const { supabase } = await requireAdmin();
    const current = withSiteDefaults(await getSetting(supabase, SITE_SETTINGS_KEY));
    const text = message.trim().slice(0, 400);
    const next: SiteSettings =
      which === "tours"
        ? { ...current, toursPaused: paused, ...(paused && text ? { toursMessage: text } : {}) }
        : { ...current, applicationsPaused: paused, ...(paused && text ? { applicationsMessage: text } : {}) };
    await putSetting(supabase, SITE_SETTINGS_KEY, next);
  } catch (err) {
    return failed(err);
  }
  const live = await revalidateSite(CACHE_TAGS.SITE);
  const what = which === "tours" ? "Tour bookings" : "Applications";
  return {
    ok: true,
    message: live
      ? `${what} ${paused ? "paused" : "open again"} on the website.`
      : `${what} ${paused ? "paused" : "opened"}. The site couldn't be told right away, so it may take up to an hour to show.`,
  };
}

/* "Send me a test email": one email to whoever's signed in, from the saved
   sender settings, so they can see Mailgun works and how it arrives. */
export async function sendTestEmail(): Promise<Result> {
  try {
    const { user } = await requireAdmin();
    if (!user.email) return { ok: false, message: "Your login has no email address to send to." };
    if (!mailConfigured()) return { ok: false, message: "Mailgun isn't set up yet, so nothing can be sent." };
    await sendMail({ to: user.email, ...testEmail() });
    return { ok: true, message: `Sent to ${user.email}. Check your inbox, and your spam folder if it isn't there.` };
  } catch (err) {
    return { ok: false, message: `Not sent: ${(err as Error).message}` };
  }
}
