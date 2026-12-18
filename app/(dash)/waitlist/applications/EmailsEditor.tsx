"use client";

import { Fragment, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import SaveBar from "@/components/SaveBar";
import { useSettingsForm } from "@/components/forms";
import { useLeaveGuard } from "@/lib/navigation-guard";
import { useDraftBackup, useSaveWhenOnline } from "@/lib/offline";
import {
  DEFAULT_WAITLIST_EMAILS,
  fillBlanks,
  paragraphsOf,
  unknownBlanks,
  WAITLIST_EMAIL_KINDS,
  withNote,
  type EmailTemplate,
  type WaitlistEmailKind,
  type WaitlistEmails,
} from "@/lib/waitlist-emails";
import { saveWaitlistEmails } from "./actions";

type Who = "student" | "parent";

// The emails' logo, from the website (as lib/app/emails.ts sends it).
const LOGO = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://www.volleystudent.com").replace(/\/+$/, "")}/images/email/volley-logo-dark.png`;

// What the preview fills the blanks with.
const SAMPLE = { name: "Alex", parent_name: "Sam", building: "Brooklyn", unit_type: "2 Bedroom" };
const SAMPLE_NOTE = "We loved your application!";

const BLANK_HINTS: Record<string, string> = {
  name: "the student's first name",
  parent_name: "their parent's first name",
  building: "the building, e.g. Brooklyn",
  unit_type: "the unit type, e.g. 2 Bedroom",
};

// "**words**" as bold, for the preview.
function Bolded({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*.+?\*\*)/g).map((part, i) =>
        /^\*\*.+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

/* The Applications page's Emails tab: the wording of Interview invite,
   Accept and Decline, to the student and to their parent. Pick an email
   on the left; edit its subject, heading and paragraphs; the preview
   under it shows it filled in, as it's sent, with a line of the admin's
   own where one would go. One Save for all of them. */
export default function EmailsEditor({ initial }: { initial: WaitlistEmails }) {
  const { value: v, setValue: setV, saved, dirty, pending, save, reset } = useSettingsForm(initial, saveWaitlistEmails);
  useLeaveGuard(dirty);
  // Unsaved changes kept on this device; Save waits out a lost connection.
  useDraftBackup("waitlist-emails", v, saved, setV);
  const saveOnline = useSaveWhenOnline(save);

  const [kind, setKind] = useState<WaitlistEmailKind>("decline");
  const [who, setWho] = useState<Who>("student");
  const meta = WAITLIST_EMAIL_KINDS.find((k) => k.kind === kind)!;
  const t = v[kind][who];
  const set = (patch: Partial<EmailTemplate>) => setV({ ...v, [kind]: { ...v[kind], [who]: { ...t, ...patch } } });
  const isDefault = (k: WaitlistEmailKind, w: Who) =>
    JSON.stringify(v[k][w]) === JSON.stringify(DEFAULT_WAITLIST_EMAILS[k][w]);

  // A blank clicked goes in where the cursor last was in the paragraphs.
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const insert = (blank: string) => {
    const el = bodyRef.current;
    const token = `{${blank}}`;
    const at = el ? el.selectionStart : t.body.length;
    const end = el ? el.selectionEnd : t.body.length;
    set({ body: t.body.slice(0, at) + token + t.body.slice(end) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  };

  const unknown = unknownBlanks(`${t.subject} ${t.heading} ${t.body}`, meta.blanks);
  const paragraphs = withNote(paragraphsOf(fillBlanks(t.body, SAMPLE)), who === "student" ? SAMPLE_NOTE : "");

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[16rem_1fr]">
      {/* The emails: each to the student and to their parent. */}
      <nav aria-label="Emails" className="space-y-4">
        {WAITLIST_EMAIL_KINDS.map((k) => (
          <div key={k.kind}>
            <p className="mb-1.5 px-1 text-xs font-medium tracking-wide text-ink/45 uppercase">{k.label}</p>
            <div className="space-y-1">
              {(["student", "parent"] as const).map((w) => {
                const on = kind === k.kind && who === w;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      setKind(k.kind);
                      setWho(w);
                    }}
                    aria-current={on}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      on ? "bg-ink text-bone" : "text-ink/70 hover:bg-white hover:text-ink"
                    }`}
                  >
                    {w === "student" ? "To the student" : "To their parent"}
                    {!isDefault(k.kind, w) && (
                      <span className={`text-[11px] ${on ? "text-bone/60" : "text-ink/40"}`}>Edited</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-6">
        <Card
          title={`${meta.label}, ${who === "student" ? "to the student" : "to their parent"}`}
          description={meta.hint}
          actions={
            !isDefault(kind, who) && (
              <button
                type="button"
                onClick={() => set(DEFAULT_WAITLIST_EMAILS[kind][who])}
                className={`${button.ghost} py-1.5! text-xs`}
              >
                <RotateCcw className="size-3.5" /> Back to the original
              </button>
            )
          }
        >
          <div className="space-y-5">
            <Field label="Subject">
              <input className={inputClass} value={t.subject} onChange={(e) => set({ subject: e.target.value })} />
            </Field>
            <Field label="Heading" hint="The big first line, e.g. Dear {name},">
              <input className={inputClass} value={t.heading} onChange={(e) => set({ heading: e.target.value })} />
            </Field>
            <Field
              label="Paragraphs"
              hint={`A blank line between paragraphs. **Two stars** around words make them bold.${
                who === "student" ? " Your own line, when you write one, goes in before the last paragraph." : ""
              } "Warm regards, The Volley team" is added at the end.`}
            >
              <textarea
                ref={bodyRef}
                rows={10}
                value={t.body}
                onChange={(e) => set({ body: e.target.value })}
                className={textareaClass}
              />
            </Field>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink/70">Blanks, filled in when it&rsquo;s sent</p>
              <div className="flex flex-wrap gap-2">
                {meta.blanks.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => insert(b)}
                    title={`Put {${b}} in the paragraphs`}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/12 bg-white px-3 py-1.5 text-xs text-ink/70 transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    <code className="font-mono text-ink">{`{${b}}`}</code>
                    <span className="text-ink/45">{BLANK_HINTS[b]}</span>
                  </button>
                ))}
              </div>
              {unknown.length > 0 && (
                <p className="mt-3 text-sm text-brick">
                  {unknown.map((b) => `{${b}}`).join(", ")} can&rsquo;t be filled in this email, so it won&rsquo;t save.
                  Use one of the blanks above.
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* As it's sent, the blanks filled with an example. */}
        <Card title="Preview" description={`With ${SAMPLE.name}, ${SAMPLE.parent_name} and Volley ${SAMPLE.building} filled in.`}>
          <div className="rounded-xl bg-bone p-4 md:p-6">
            <p className="mb-3 text-xs text-ink/55">
              Subject: <span className="text-ink">{fillBlanks(t.subject, SAMPLE).replace(/\*\*/g, "")}</span>
            </p>
            <div className="mx-auto max-w-xl bg-white">
              <div className="border-b border-bone px-6 py-4">
                {/* The logo the emails carry (lib/app/emails.ts), from the website. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- the website's file, as the email has it */}
                <img src={LOGO} alt="Volley" width={110} height={66} className="h-auto w-27.5" />
              </div>
              <div className="space-y-4 px-6 py-6 text-[15px] leading-relaxed text-ink">
                <p className="text-2xl">
                  <Bolded text={fillBlanks(t.heading, SAMPLE)} />
                </p>
                {paragraphs.map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    <Bolded text={p} />
                  </p>
                ))}
                <p className="pt-2">
                  Warm regards,
                  <br />
                  The Volley team
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <SaveBar dirty={dirty} pending={pending} waiting={saveOnline.waiting} onSave={saveOnline.save} onDiscard={reset} />
    </div>
  );
}
