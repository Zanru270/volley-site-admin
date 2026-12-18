"use client";

import { useState } from "react";
import { CircleCheck, Loader2, Pause, Play, Send, TriangleAlert } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { Badge, button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import SaveBar from "@/components/SaveBar";
import ImageUploader from "@/components/ImageUploader";
import { useAction, useSettingsForm } from "@/components/forms";
import { useLeaveGuard } from "@/lib/navigation-guard";
import { useDraftBackup, useSaveWhenOnline } from "@/lib/offline";
import type { EmailSender } from "@/lib/email-settings";
import { DEFAULT_SITE_SETTINGS, DESCRIPTION_MAX, type SiteSettings } from "@/lib/site-settings";
import { saveSettings, sendTestEmail, setPaused, type SettingsValue } from "./actions";

// The shape the website's link previews use: 1200 × 630.
const SHARE_ASPECT = 1200 / 630;

/* The admin's settings, one page with one save bar:
   - Email check: whether Mailgun is set up, and a test email to yourself.
   - Sending: who emails come from and where replies go (every email the
     admin and the website send). Who on the team hears about what is set
     on each page (components/NotifySettingsButton.tsx).
   - Contact details: the WhatsApp contact and Instagram handle the
     website shows.
   - Google and link previews: the website's description and share photo.
   - Pause: turn off tour bookings or applications, with a message.
   A blank email field uses the server's own setting, shown as its
   placeholder; a blank website field uses the default, also shown. */
export default function SettingsEditor({
  initial,
  mailReady,
  domain,
  fallback,
  me,
}: {
  initial: SettingsValue;
  mailReady: boolean;
  domain: string;
  fallback: { from: string; replyTo: string };
  // The signed-in admin's address, where the test email goes.
  me: string;
}) {
  const { value: v, setValue: setV, saved, setSaved, dirty, pending, save, reset } = useSettingsForm(initial, saveSettings);
  useLeaveGuard(dirty);
  // Unsaved changes kept on this device; Save waits out a lost connection.
  useDraftBackup("settings", v, saved, setV);
  const saveOnline = useSaveWhenOnline(save);
  const test = useAction();
  const setEmail = (patch: Partial<EmailSender>) => setV({ ...v, email: { ...v.email, ...patch } });
  const setSite = (patch: Partial<SiteSettings>) => setV({ ...v, site: { ...v.site, ...patch } });
  const e = v.email;
  const s = v.site;
  const offDomain = domain && e.fromEmail.includes("@") && !e.fromEmail.toLowerCase().endsWith(`@${domain.toLowerCase()}`);
  const d = DEFAULT_SITE_SETTINGS;
  const toast = useToast();
  const confirm = useConfirm();
  // Which pause button is saving, for its spinner.
  const [pausing, setPausing] = useState<"tours" | "applications" | null>(null);

  /* A pause button: asks first, then saves that switch on its own, straight
     away (no save bar). The rest of the page's unsaved changes stay as
     they are. */
  const togglePause = async (which: "tours" | "applications") => {
    if (pausing) return;
    const flag = which === "tours" ? "toursPaused" : "applicationsPaused";
    const msgKey = which === "tours" ? "toursMessage" : "applicationsMessage";
    const paused = !saved.site[flag];
    const what = which === "tours" ? "tour bookings" : "applications";
    const yes = await confirm(
      paused
        ? {
            title: `Pause ${what}?`,
            message: `No one can ${which === "tours" ? "book a tour" : "apply"} on the website until you press play again. They'll see your message instead of the form.`,
            confirmText: "Pause",
            variant: "warning",
          }
        : {
            title: `Open ${what} again?`,
            message: `People can ${which === "tours" ? "book tours" : "apply"} on the website again straight away.`,
            confirmText: "Open again",
            variant: "confirm",
          },
    );
    if (!yes) return;
    setPausing(which);
    try {
      const result = await setPaused(which, paused, v.site[msgKey]);
      toast.result(result);
      if (result.ok) {
        const message = paused && v.site[msgKey].trim() ? v.site[msgKey].trim() : saved.site[msgKey];
        setSaved({ ...saved, site: { ...saved.site, [flag]: paused, ...(paused ? { [msgKey]: message } : {}) } });
        setV({ ...v, site: { ...v.site, [flag]: paused, ...(paused ? { [msgKey]: message } : {}) } });
      }
    } catch (err) {
      toast.error("Not saved", (err as Error).message);
    } finally {
      setPausing(null);
    }
  };

  return (
    <div className="space-y-8 pb-24">
      <Card
        title="Email check"
        description="Whether emails can go out, and a test to see how they arrive."
        actions={
          <button
            type="button"
            disabled={!mailReady || test.pending}
            onClick={() => test.run(sendTestEmail, "Test email")}
            className={`${button.secondary} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Send className="size-4" />
            {test.pending ? "Sending…" : "Send me a test email"}
          </button>
        }
      >
        {mailReady ? (
          <p className="flex items-start gap-3 text-sm leading-relaxed text-ink/80">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-green" />
            <span>
              Mailgun is set up, sending from <strong className="font-medium">{domain}</strong>. The test goes to{" "}
              {me || "you"}, from the saved settings below{dirty ? " (save your changes first to test them)" : ""}.
            </span>
          </p>
        ) : (
          <p className="flex items-start gap-3 rounded-xl border border-yellow bg-yellow/25 px-4 py-3 text-sm leading-relaxed text-ink/80">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              No emails can go out yet: the Mailgun API key and sending domain still need adding to the server&rsquo;s
              settings. Everything here is kept until then.
            </span>
          </p>
        )}
      </Card>

      <Card title="Sending" description="Every email: tours, the waitlist and interviews, the newsletter, and its welcome email.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="From name" hint="What people see as the sender, e.g. Volley.">
            <input className={inputClass} value={e.fromName} onChange={(ev) => setEmail({ fromName: ev.target.value })} placeholder="Volley" />
          </Field>
          <Field
            label="From address"
            hint={domain ? `Needs to be an address on ${domain}, or emails may not arrive.` : "An address on the Mailgun sending domain."}
          >
            <input
              type="email"
              className={inputClass}
              value={e.fromEmail}
              onChange={(ev) => setEmail({ fromEmail: ev.target.value })}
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
              value={e.replyTo}
              onChange={(ev) => setEmail({ replyTo: ev.target.value })}
              placeholder={fallback.replyTo || "elaine@bowandarc.co.za"}
            />
          </Field>
        </div>
        {offDomain && (
          <p className="mt-4 text-sm text-brick">
            That From address isn&rsquo;t on {domain}. Use one that is, and put this one as the Reply-to instead.
          </p>
        )}
        <p className="mt-5 text-sm leading-relaxed text-ink/50">
          Who on the team is emailed, and whether visitors get a confirmation, is set on each page: Tour bookings and
          Waitlist &gt; Applications, under Email settings.
        </p>
      </Card>

      <Card title="Contact details" description="Shown on the website: Book a Tour, the viewing schedule, the WhatsApp button and each building's page.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="WhatsApp number" hint="Where the WhatsApp button and Book a Tour's questions go.">
            <input
              type="tel"
              className={inputClass}
              value={s.whatsappNumber}
              onChange={(ev) => setSite({ whatsappNumber: ev.target.value })}
              placeholder={d.whatsappNumber}
            />
          </Field>
          <Field label="Whose number it is" hint={`As in "WhatsApp ${s.whatsappName || d.whatsappName} on …".`}>
            <input
              className={inputClass}
              value={s.whatsappName}
              onChange={(ev) => setSite({ whatsappName: ev.target.value })}
              placeholder={d.whatsappName}
            />
          </Field>
          <Field label="Instagram handle" hint="Under each building's area, linked to the account." className="md:col-span-2">
            <div className="flex items-center">
              <span className="rounded-l-lg border border-r-0 border-ink/15 bg-bone/50 px-3 py-2.5 text-sm text-ink/55">@</span>
              <input
                className={`${inputClass} rounded-l-none`}
                value={s.instagram}
                onChange={(ev) => setSite({ instagram: ev.target.value.replace(/^@/, "") })}
                placeholder={d.instagram}
              />
            </div>
          </Field>
        </div>
      </Card>

      <Card title="Google and link previews" description="What Google shows under the website's name, and the card when a link is shared on WhatsApp or social media.">
        <div className="space-y-6">
          <Field
            label="Description"
            hint={
              <>
                Pages without their own (the home page, for one) use this. Keep it under {DESCRIPTION_MAX} characters, or
                Google cuts it off.{" "}
                <span className={s.description.length > DESCRIPTION_MAX ? "font-medium text-brick" : ""}>
                  {s.description.length}/{DESCRIPTION_MAX}
                </span>
              </>
            }
          >
            <textarea
              rows={3}
              className={textareaClass}
              value={s.description}
              onChange={(ev) => setSite({ description: ev.target.value })}
              placeholder={d.description}
            />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink">Link preview photo</p>
            <p className="mb-3 text-xs text-ink/50">
              Shown when someone shares the home page, or any page without a photo of its own. A building&rsquo;s page
              shows its own photo (its card&rsquo;s, or its first slideshow photo), and an article its own. Cropped to
              1200 × 630, the shape WhatsApp, Facebook and LinkedIn use.
            </p>
            <ImageUploader
              value={s.shareImage || null}
              onChange={(url) => setSite({ shareImage: url ?? "" })}
              aspect={SHARE_ASPECT}
              recommendedWidth={1200}
              slotLabel="link previews"
              label="Add a preview photo"
              folder="share"
            />
          </div>
          <Preview description={s.description || d.description} image={s.shareImage} />
        </div>
      </Card>

      <Card
        title="Pause"
        description="Stop taking tour bookings or applications for a while. Their buttons stay, and open your message instead of the form. The pause and play buttons work straight away."
        actions={
          (s.toursPaused || s.applicationsPaused) && <Badge tone="orange">{s.toursPaused && s.applicationsPaused ? "Both paused" : "Paused"}</Badge>
        }
      >
        <div className="space-y-3">
          <PauseSwitch
            label="Tour bookings"
            on={s.toursPaused}
            saving={pausing === "tours"}
            onToggle={() => togglePause("tours")}
            message={s.toursMessage}
            onMessage={(toursMessage) => setSite({ toursMessage })}
            placeholder={d.toursMessage}
          />
          <PauseSwitch
            label="Applications"
            on={s.applicationsPaused}
            saving={pausing === "applications"}
            onToggle={() => togglePause("applications")}
            message={s.applicationsMessage}
            onMessage={(applicationsMessage) => setSite({ applicationsMessage })}
            placeholder={d.applicationsMessage}
          />
        </div>
      </Card>

      <SaveBar dirty={dirty} pending={pending} waiting={saveOnline.waiting} onSave={saveOnline.save} onDiscard={reset} />
    </div>
  );
}

/* One form's pause and play: whether it's open, and a small button that
   pauses it (or plays it again) straight away, with its spinner while it
   saves. The message saves with the rest of the page. */
function PauseSwitch({
  label,
  on,
  saving,
  onToggle,
  message,
  onMessage,
  placeholder,
}: {
  label: string;
  on: boolean;
  saving: boolean;
  onToggle: () => void;
  message: string;
  onMessage: (message: string) => void;
  placeholder: string;
}) {
  return (
    <div className={`rounded-xl border p-4 transition-colors md:p-5 ${on ? "border-[#f3ad55] bg-[#f3ad55]/10" : "border-ink/10 bg-white"}`}>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
            {label}
            <Badge tone={on ? "orange" : "lemon"}>{on ? "Paused" : "Open"}</Badge>
          </p>
          <p className="mt-0.5 text-xs text-ink/55">
            {on ? "Paused: their button opens your message instead of the form." : "Open: taking them as usual."}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          disabled={saving}
          aria-pressed={on}
          aria-busy={saving}
          aria-label={on ? `Play: open ${label.toLowerCase()} again` : `Pause ${label.toLowerCase()}`}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#3a3a38] text-white transition-all hover:bg-black active:scale-90 focus-visible:ring-3 focus-visible:ring-ink/20 focus-visible:outline-none disabled:cursor-wait disabled:hover:bg-[#3a3a38]"
        >
          {saving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : on ? (
            <Play className="size-3.5 translate-x-px fill-current" />
          ) : (
            <Pause className="size-3.5 fill-current" />
          )}
        </button>
      </div>
      {on && (
        <Field label="Their message" hint="What people see instead of the form. Changes here save with the save bar." className="mt-4">
          <textarea rows={2} className={textareaClass} value={message} onChange={(ev) => onMessage(ev.target.value)} placeholder={placeholder} />
        </Field>
      )}
    </div>
  );
}

/* Roughly how a shared link looks in WhatsApp: the photo, the site's
   name and the description. */
function Preview({ description, image }: { description: string; image: string }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium tracking-wide text-ink/45 uppercase">Preview</p>
      <div className="max-w-sm overflow-hidden rounded-xl border border-ink/10 bg-[#f0f2f5]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- an uploaded photo, at any URL
          <img src={image} alt="" className="aspect-[1200/630] w-full object-cover" />
        ) : (
          <div className="flex aspect-[1200/630] items-center justify-center text-xs text-ink/40">No preview photo</div>
        )}
        <div className="px-3 py-2.5">
          <p className="text-sm font-medium text-ink">Volley®</p>
          <p className="line-clamp-2 text-xs text-ink/60">{description}</p>
          <p className="mt-1 text-[11px] text-ink/40">volleystudent.com</p>
        </div>
      </div>
    </div>
  );
}
