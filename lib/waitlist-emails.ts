/* The wording of the waitlist's decision emails, as the Applications
   page's Emails tab edits it (the `waitlist_emails` setting). Each is a
   subject, a heading and paragraphs (a blank line between them), with
   blanks filled in when it's sent:

     {name}         the student's first name
     {parent_name}  their parent's first name
     {building}     the building: "Brooklyn" (write "Volley {building}")
     {unit_type}    the unit type: "2 Bedroom" (Accept only)

   **Two stars** around words make them bold. The admin's own line, when
   one's written, goes in before the last paragraph. The frame (the Volley
   wordmark, colours, "Warm regards, The Volley team") is lib/app/emails.ts.

   Shared by the server (sending, previews) and the editor (its preview),
   so nothing here is server-only. */

export type EmailTemplate = { subject: string; heading: string; body: string };
export type EmailPair = { student: EmailTemplate; parent: EmailTemplate };
export type WaitlistEmails = { interview: EmailPair; accept: EmailPair; decline: EmailPair };
export type WaitlistEmailKind = keyof WaitlistEmails;

export const WAITLIST_EMAIL_KEY = "waitlist_emails";

export const WAITLIST_EMAIL_KINDS: { kind: WaitlistEmailKind; label: string; hint: string; blanks: string[] }[] = [
  {
    kind: "interview",
    label: "Interview invite",
    hint: "Sent by “Invite, date later”: they're shortlisted, and the time comes later.",
    blanks: ["name", "parent_name", "building"],
  },
  {
    kind: "accept",
    label: "Accept",
    hint: "Sent by Accept: they have a place, and the office will be in touch.",
    blanks: ["name", "parent_name", "building", "unit_type"],
  },
  {
    kind: "decline",
    label: "Decline",
    hint: "Sent by Decline: there's no room for them this time.",
    blanks: ["name", "parent_name"],
  },
];

// The wording as it was written into the code, and what "Reset" goes back to.
export const DEFAULT_WAITLIST_EMAILS: WaitlistEmails = {
  interview: {
    student: {
      subject: "You've been shortlisted for an interview at Volley {building}",
      heading: "Good news, {name}!",
      body: [
        "Thank you for joining the Volley waitlist. We're happy to let you know that you've been shortlisted for an interview for **Volley {building}**.",
        "Elaine from the Volley office will be in touch shortly to set a day and time that suits you.",
        "If you have any questions before then, just reply to this email.",
      ].join("\n\n"),
    },
    parent: {
      subject: "{name} has been shortlisted for an interview at Volley {building}",
      heading: "Dear {parent_name},",
      body: [
        "We're happy to let you know that {name} has been shortlisted for an interview for **Volley {building}**.",
        "Elaine from the Volley office will be in touch with {name} shortly to set a day and time.",
        "If you have any questions, just reply to this email.",
      ].join("\n\n"),
    },
  },
  accept: {
    student: {
      subject: "Congratulations, {name}! You have a place at Volley {building}",
      heading: "Congratulations, {name}!",
      body: [
        "We're thrilled to let you know that you've been accepted at Volley, for **a {unit_type} at Volley {building}**.",
        "Elaine from the Volley office will be in touch shortly with the next steps: your lease, your deposit and moving in.",
        "If you have any questions before then, just reply to this email.",
      ].join("\n\n"),
    },
    parent: {
      subject: "{name} has a place at Volley {building}",
      heading: "Dear {parent_name},",
      body: [
        "We're delighted to let you know that {name} has been accepted at Volley, for **a {unit_type} at Volley {building}**.",
        "Elaine from the Volley office will be in touch with the next steps: the lease, the deposit and moving in.",
        "If you have any questions, just reply to this email.",
      ].join("\n\n"),
    },
  },
  decline: {
    student: {
      subject: "Your Volley waitlist application",
      heading: "Dear {name},",
      body: [
        "Thank you for joining the Volley waitlist, and for your interest in living with us.",
        "We're sorry to let you know that we aren't able to offer you a room this time. We had far more applications than rooms, and this was a hard decision.",
        "We wish you all the best for your studies, and hope our paths cross again.",
      ].join("\n\n"),
    },
    parent: {
      subject: "{name}'s Volley waitlist application",
      heading: "Dear {parent_name},",
      body: [
        "Thank you for {name}'s application to the Volley waitlist.",
        "We're sorry to let you know that we aren't able to offer {name} a room this time. We had far more applications than rooms, and this was a hard decision.",
        "We wish {name} all the best for their studies.",
      ].join("\n\n"),
    },
  },
};

/* A saved setting over the defaults: any email, or part of one, missing
   or left empty keeps the default's. */
export function withDefaults(saved: unknown): WaitlistEmails {
  const s = (saved ?? {}) as Partial<Record<WaitlistEmailKind, Partial<Record<keyof EmailPair, Partial<EmailTemplate>>>>>;
  const out = structuredClone(DEFAULT_WAITLIST_EMAILS);
  for (const kind of Object.keys(out) as WaitlistEmailKind[])
    for (const who of ["student", "parent"] as const)
      for (const part of ["subject", "heading", "body"] as const) {
        const value = s[kind]?.[who]?.[part];
        if (typeof value === "string" && value.trim()) out[kind][who][part] = value;
      }
  return out;
}

export type EmailBlanks = { name: string; parent_name?: string; building?: string; unit_type?: string };

// "{name}" → "Alex"; a blank with nothing to fill it is left out.
export const fillBlanks = (text: string, blanks: EmailBlanks) =>
  text.replace(/\{(name|parent_name|building|unit_type)\}/g, (_, key: keyof EmailBlanks) => blanks[key] ?? "");

// Paragraphs: split on blank lines, trimmed, empty ones dropped.
export const paragraphsOf = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

// The admin's own line goes before the last paragraph (the sign-off line).
export function withNote(paragraphs: string[], note: string) {
  const n = note.trim();
  if (!n) return paragraphs;
  if (paragraphs.length < 2) return [...paragraphs, n];
  return [...paragraphs.slice(0, -1), n, paragraphs.at(-1)!];
}

// Any blank a template uses that this email can't fill, for the editor to warn about.
export function unknownBlanks(text: string, allowed: string[]) {
  return [...new Set([...text.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]))].filter((b) => !allowed.includes(b));
}
