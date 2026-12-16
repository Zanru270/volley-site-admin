"use server";

import { requireAdmin } from "@/lib/auth";
import { putSetting } from "@/lib/settings";
import { failed, type Result } from "@/lib/result";
import { SENDER_KEY, TEAM_KEY, type EmailSettings } from "@/lib/email-settings";

const EMAIL = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

/* Saves the Settings page's email settings: who emails come from (which
   the website reads too) and the team's addresses (admins only), each in
   its own setting (lib/email-settings.ts). */
export async function saveEmailSettings(v: EmailSettings): Promise<Result> {
  const fromName = v.fromName.trim().replace(/[<>"]/g, "");
  const fromEmail = v.fromEmail.trim();
  const replyTo = v.replyTo.trim();
  const notify = [...new Set(v.notify.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (fromEmail && !EMAIL.test(fromEmail)) return { ok: false, message: "Check the From address: it isn't an email address." };
  if (fromName && !fromEmail) return { ok: false, message: "Add the From address to go with the name." };
  if (replyTo && !EMAIL.test(replyTo)) return { ok: false, message: "Check the Reply-to address: it isn't an email address." };
  const bad = notify.find((e) => !EMAIL.test(e));
  if (bad) return { ok: false, message: `"${bad}" isn't an email address.` };
  try {
    const { supabase } = await requireAdmin();
    await putSetting(supabase, SENDER_KEY, { fromName, fromEmail, replyTo });
    await putSetting(supabase, TEAM_KEY, { notify });
    return { ok: true, message: "Saved. Emails use these from now on." };
  } catch (err) {
    return failed(err);
  }
}
