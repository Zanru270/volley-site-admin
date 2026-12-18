import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { readEmailSettings } from "@/lib/email-settings";
import { mailConfigured } from "@/lib/app/mailgun";
import SettingsEditor from "./SettingsEditor";
import { getSetting } from "@/lib/settings";
import { SITE_SETTINGS_KEY, withSiteDefaults } from "@/lib/site-settings";

export const metadata: Metadata = { title: "Settings" };

const SETTINGS_DESCRIPTION =
  "Emails and who they come from, the website's contact details, how it shows on Google and in shared links, and pausing tours or applications.";

/* The admin's settings (SettingsEditor.tsx says what's on it). What the env has is shown as the
   fallback, so a blank field says what's used instead. */
export default async function SettingsPage() {
  const { supabase, user } = await requireAdmin();
  const [{ fromName, fromEmail, replyTo }, site] = await Promise.all([
    readEmailSettings(),
    getSetting(supabase, SITE_SETTINGS_KEY),
  ]);
  const initial = { email: { fromName, fromEmail, replyTo }, site: withSiteDefaults(site) };
  const domain = process.env.MAILGUN_DOMAIN ?? "";
  return (
    <>
      <PageHeader icon={Settings} title="Settings" description={SETTINGS_DESCRIPTION} />
      <SettingsEditor
        initial={initial}
        me={user.email ?? ""}
        mailReady={mailConfigured() && domain.includes(".")}
        domain={domain.includes(".") ? domain : ""}
        fallback={{
          from: process.env.MAILGUN_FROM_EMAIL ?? "",
          replyTo: process.env.MAILGUN_REPLY_TO ?? "",
        }}
      />
    </>
  );
}
