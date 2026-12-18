import { appSupabase } from "@/lib/appSupabase";
import { createServiceClient } from "@/lib/supabase/service";
import { notifySettings } from "@/lib/email-settings";
import { mailConfigured, sendMail } from "@/lib/app/mailgun";
import { applicationReceived, applicationTeam, tourBooked, tourTeam } from "@/lib/app/emails";

/* POST /api/notify  { kind: "tour" | "waitlist", id }

   The website calls this right after it saves a tour booking or a
   waitlist application, with the shared secret in the Authorization
   header ("Bearer <REVALIDATE_SECRET>"), as it does for /api/revalidate.
   This admin then sends what that page's Email settings have on: the
   visitor's confirmation and the team's note. The website can't send
   them itself: the team's addresses are admin-only.

   Only the id is trusted from the request: the booking or application is
   read back from the Volley app's database, and only one saved in the
   last 15 minutes is emailed about, so an old one is never re-sent.
   proxy.ts lets this one path through without a login. */

const FRESH_MS = 15 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "2027-01-09", "10:00", "10:30" → "Saturday 9 January, 10:00 to 10:30".
function whenOf(date: string, from: string, to: string) {
  const day = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return `${day}, ${from} to ${to}`;
}

async function send(list: { to: string; mail: { subject: string; html: string; text: string } }[]) {
  const results = await Promise.allSettled(list.map(({ to, mail }) => sendMail({ to, ...mail })));
  return results.flatMap((r, i) => (r.status === "rejected" ? [`${list[i].to}: ${(r.reason as Error).message}`] : []));
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ message: "Invalid token" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { kind?: string; id?: string } | null;
  const kind = body?.kind;
  const id = body?.id ?? "";
  if ((kind !== "tour" && kind !== "waitlist") || !UUID.test(id))
    return Response.json({ message: "Expected { kind: 'tour' | 'waitlist', id }" }, { status: 400 });

  const app = appSupabase();
  if (!app) return Response.json({ message: "The Volley app's database isn't connected" }, { status: 503 });
  if (!mailConfigured()) return Response.json({ sent: 0, message: "Mailgun isn't set up" });

  const settings = await notifySettings(kind === "tour" ? "tours" : "waitlist");
  const team = settings.team ? settings.emails : [];
  if (!settings.confirm && !team.length) return Response.json({ sent: 0, message: "Both emails are off" });

  const admin = new URL(request.url).origin;
  const list: { to: string; mail: { subject: string; html: string; text: string } }[] = [];

  if (kind === "tour") {
    const { data: b, error } = await app.from("tour_bookings").select("*").eq("id", id).maybeSingle();
    if (error || !b) return Response.json({ message: error?.message ?? "No such booking" }, { status: 404 });
    if (Date.now() - new Date(b.created_at).getTime() > FRESH_MS)
      return Response.json({ message: "Too old to email about" }, { status: 409 });
    const { data: loc } = await createServiceClient()
      .from("locations")
      .select("address, name")
      .eq("slug", b.house)
      .maybeSingle();
    const tour = {
      name: b.name,
      surname: b.surname,
      email: b.email,
      phone: b.phone,
      building: b.house_name || `Volley ${(loc?.name as string | null) || b.house}`,
      when: whenOf(b.date, b.start_time, b.end_time),
      address: (loc?.address as string | null) ?? "",
      party: b.party ?? "",
      notes: b.notes ?? "",
    };
    if (settings.confirm) list.push({ to: b.email, mail: tourBooked(tour) });
    for (const to of team) list.push({ to, mail: tourTeam(tour, `${admin}/bookings`) });
  } else {
    const { data: a, error } = await app.from("waitlist").select("*").eq("id", id).maybeSingle();
    if (error || !a) return Response.json({ message: error?.message ?? "No such application" }, { status: 404 });
    if (Date.now() - new Date(a.created_at).getTime() > FRESH_MS)
      return Response.json({ message: "Too old to email about" }, { status: 409 });
    if (settings.confirm) list.push({ to: a.email, mail: applicationReceived(a) });
    for (const to of team) list.push({ to, mail: applicationTeam(a, `${admin}/waitlist/applications?open=${id}`) });
  }

  const failures = await send(list);
  if (failures.length) console.error("[notify]", failures.join("; "));
  return Response.json({ sent: list.length - failures.length, failed: failures.length });
}
