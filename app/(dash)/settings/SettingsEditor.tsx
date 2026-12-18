"use client";

import { TriangleAlert } from "lucide-react";
import { Card, Field, inputClass } from "@/components/ui";
import SaveBar from "@/components/SaveBar";
import { useSettingsForm } from "@/components/forms";
import { useLeaveGuard } from "@/lib/navigation-guard";
import { useDraftBackup, useSaveWhenOnline } from "@/lib/offline";
import type { EmailSender } from "@/lib/email-settings";
import { saveEmailSettings } from "./actions";

/* Email settings: who emails come from and where replies go (every email
   the admin and the website send). Who on the team hears about what is on
   each page (components/NotifySettingsButton.tsx). A blank field uses the server's own setting, shown as its
   placeholder. The save bar comes up once anything changes. */
export default function SettingsEditor({
  initial,
  mailReady,
  domain,
  fallback,
}: {
  initial: EmailSender;
  mailReady: boolean;
  domain: string;
  fallback: { from: string; replyTo: string };
}) {
  const { value: v, setValue: setV, saved, dirty, pending, save, reset } = useSettingsForm(initial, saveEmailSettings);
  useLeaveGuard(dirty);
  // Unsaved changes kept on this device; Save waits out a lost connection.
  useDraftBackup("settings-email", v, saved, setV);
  const saveOnline = useSaveWhenOnline(save);
  const set = (patch: Partial<EmailSender>) => setV({ ...v, ...patch });
  const offDomain = domain && v.fromEmail.includes("@") && !v.fromEmail.toLowerCase().endsWith(`@${domain.toLowerCase()}`);

  return (
    <div className="space-y-8 pb-24">
      {!mailReady && (
        <p className="flex items-start gap-3 rounded-2xl border border-yellow bg-yellow/25 px-5 py-4 text-sm leading-relaxed text-ink/80">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            No emails can go out yet: the Mailgun API key and sending domain still need adding to the server&rsquo;s
            settings. These settings are kept until then.
          </span>
        </p>
      )}

      <Card title="Sending" description="Every email: the waitlist and interview emails, the newsletter, and its welcome email.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="From name" hint="What people see as the sender, e.g. Volley.">
            <input className={inputClass} value={v.fromName} onChange={(e) => set({ fromName: e.target.value })} placeholder="Volley" />
          </Field>
          <Field
            label="From address"
            hint={domain ? `Needs to be an address on ${domain}, or emails may not arrive.` : "An address on the Mailgun sending domain."}
          >
            <input
              type="email"
              className={inputClass}
              value={v.fromEmail}
              onChange={(e) => set({ fromEmail: e.target.value })}
              placeholder={fallback.from || (domain ? `noreply@${domain}` : "noreply@…")}
            />
          </Field>
          <Field
            label="Reply-to address"
            hint="Where replies go: the inbox someone reads. Contact form messages are sent here too."
            className="md:col-span-2"
          >
            <input
              type="email"
              className={inputClass}
              value={v.replyTo}
              onChange={(e) => set({ replyTo: e.target.value })}
              placeholder={fallback.replyTo || "elaine@bowandarc.co.za"}
            />
          </Field>
        </div>
        {offDomain && (
          <p className="mt-4 text-sm text-brick">
            That From address isn&rsquo;t on {domain}. Use one that is, and put this one as the Reply-to instead.
          </p>
        )}
      </Card>

      <p className="text-sm leading-relaxed text-ink/60">
        Who on the team is emailed, and whether visitors get a confirmation, is set on each page: Tour bookings and
        Waitlist &gt; Applications, under Email settings.
      </p>

      <SaveBar dirty={dirty} pending={pending} waiting={saveOnline.waiting} onSave={saveOnline.save} onDiscard={reset} />
    </div>
  );
}
