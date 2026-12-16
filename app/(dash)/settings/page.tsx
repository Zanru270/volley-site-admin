import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { readEmailSettings } from "@/lib/email-settings";
import { mailConfigured } from "@/lib/app/mailgun";
import SettingsEditor from "./SettingsEditor";

export const metadata: Metadata = { title: "Settings" };

const SETTINGS_DESCRIPTION =
  "Who the website's and the admin's emails come from, where replies go, and who on the team hears about the waitlist.";

/* The admin's settings: for now, email. What the env has is shown as the
   fallback, so a blank field says what's used instead. */
export default async function SettingsPage() {
  await requireAdmin();
  const initial = await readEmailSettings();
  const domain = process.env.MAILGUN_DOMAIN ?? "";
  return (
    <>
      <PageHeader icon={Settings} title="Settings" description={SETTINGS_DESCRIPTION} />
      <SettingsEditor
        initial={initial}
        mailReady={mailConfigured() && domain.includes(".")}
        domain={domain.includes(".") ? domain : ""}
        fallback={{
          from: process.env.MAILGUN_FROM_EMAIL ?? "",
          replyTo: process.env.MAILGUN_REPLY_TO ?? "",
          notify: process.env.WAITLIST_NOTIFY_EMAIL ?? "",
        }}
      />
    </>
  );
}
