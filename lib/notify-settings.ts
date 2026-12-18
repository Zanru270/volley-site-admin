/* The emails a new tour booking or waitlist application sends, as each
   page's "Email settings" panel keeps them (Tour bookings, and Waitlist >
   Applications). One setting per page, readable by admins only
   (supabase/notify-settings.sql), since it holds the team's addresses:

   - confirm: the visitor gets a "you're booked" / "we've got your
     application" email.
   - team:    everyone in `emails` hears about each new one.
   - emails:  the team's addresses. On the waitlist they're also who hears
     when someone is invited to an interview or accepted.

   The website doesn't send these itself (it can't read the addresses): it
   asks this admin to, at /api/notify. Shared by the panel and the server,
   so no server-only imports here. */

export type NotifySettings = { confirm: boolean; team: boolean; emails: string[] };

export const NOTIFY_KEYS = { tours: "notify_tours", waitlist: "notify_waitlist" } as const;
export type NotifyKind = keyof typeof NOTIFY_KEYS;

export const DEFAULT_NOTIFY: NotifySettings = { confirm: true, team: true, emails: [] };

export function notifyWithDefaults(value: unknown): NotifySettings {
  const v = (value && typeof value === "object" ? value : {}) as Partial<NotifySettings>;
  return {
    confirm: typeof v.confirm === "boolean" ? v.confirm : DEFAULT_NOTIFY.confirm,
    team: typeof v.team === "boolean" ? v.team : DEFAULT_NOTIFY.team,
    emails: Array.isArray(v.emails) ? v.emails.filter((e): e is string => typeof e === "string") : [],
  };
}
