"use client";

import { useState } from "react";
import { Mail, TriangleAlert } from "lucide-react";
import EditModal from "@/components/EditModal";
import { StringList, useAction } from "@/components/forms";
import { button, Toggle } from "@/components/ui";
import type { NotifyKind, NotifySettings } from "@/lib/notify-settings";
import { saveNotifySettings } from "@/lib/notify-actions";

const WORDS: Record<NotifyKind, { confirm: string; confirmHint: string; team: string; teamHint: string; list: string }> = {
  tours: {
    confirm: "Send them a confirmation",
    confirmHint: "Whoever books gets an email with the building, day, time and address.",
    team: "Tell the team",
    teamHint: "Everyone below gets an email about each new booking, with their details.",
    list: "Each new booking goes to",
  },
  waitlist: {
    confirm: "Send them a confirmation",
    confirmHint: "Whoever applies gets an email saying their application is in, and what happens next.",
    team: "Tell the team",
    teamHint: "Everyone below gets an email about each new application.",
    list: "New applications, interview invites and acceptances go to",
  },
};

/* A page's "Email settings" button and panel (Tour bookings, and Waitlist >
   Applications): whether a new booking or application emails the visitor
   and the team, and who the team is. Saved as soon as Save is pressed. */
export default function NotifySettingsButton({
  kind,
  initial,
  fallback,
  mailReady,
}: {
  kind: NotifyKind;
  initial: NotifySettings;
  // Who's emailed when no one's been added (the waitlist's older list).
  fallback: string[];
  mailReady: boolean;
}) {
  const words = WORDS[kind];
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(initial);
  const { pending, run } = useAction();
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  const set = (patch: Partial<NotifySettings>) => setV({ ...v, ...patch });
  const on = [initial.confirm && "confirmation", initial.team && "team"].filter(Boolean).length;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setV(initial);
          setOpen(true);
        }}
        className={button.secondary}
      >
        <Mail className="size-4" />
        Email settings
        <span className="text-xs text-ink/45">{on === 2 ? "On" : on === 0 ? "Off" : "Partly on"}</span>
      </button>

      <EditModal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Email settings"
        formId={`notify-${kind}`}
        isSaving={pending}
        dirty={dirty}
      >
        <form
          id={`notify-${kind}`}
          className="space-y-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => saveNotifySettings(kind, v), "Email settings")) setOpen(false);
          }}
        >
          {!mailReady && (
            <p className="flex items-start gap-3 rounded-xl border border-yellow bg-yellow/25 px-4 py-3 text-sm leading-relaxed text-ink/80">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>No emails go out until Mailgun is set up. These settings are kept until then.</span>
            </p>
          )}
          <Toggle
            checked={v.confirm}
            onChange={(confirm) => set({ confirm })}
            label={words.confirm}
            description={words.confirmHint}
          />
          <Toggle checked={v.team} onChange={(team) => set({ team })} label={words.team} description={words.teamHint} />
          <div>
            <p className="mb-2 text-sm font-medium text-ink">{words.list}</p>
            <StringList
              type="email"
              values={v.emails}
              onChange={(emails) => set({ emails })}
              addLabel="Add someone"
              placeholder="name@bowandarc.co.za"
            />
            {!v.emails.length && (
              <p className="mt-3 text-sm text-ink/50">
                {fallback.length
                  ? `No one added, so these go to ${fallback.join(", ")}.`
                  : "No one added, so the team isn't emailed."}
              </p>
            )}
          </div>
        </form>
      </EditModal>
    </>
  );
}
