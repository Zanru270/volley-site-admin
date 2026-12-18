"use server";

import { requireAdmin } from "@/lib/auth";
import { putSetting } from "@/lib/settings";
import { failed, type Result } from "@/lib/result";
import { SENDER_KEY, type EmailSender } from "@/lib/email-settings";

const EMAIL = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

/* Saves the Settings page's email settings: who emails come from and
   where replies go (which the website reads too; lib/email-settings.ts). */
export async function saveEmailSettings(v: EmailSender): Promise<Result> {
  const fromName = v.fromName.trim().replace(/[<>"]/g, "");
  const fromEmail = v.fromEmail.trim();
  const replyTo = v.replyTo.trim();
  if (fromEmail && !EMAIL.test(fromEmail)) return { ok: false, message: "Check the From address: it isn't an email address." };
  if (fromName && !fromEmail) return { ok: false, message: "Add the From address to go with the name." };
  if (replyTo && !EMAIL.test(replyTo)) return { ok: false, message: "Check the Reply-to address: it isn't an email address." };
  try {
    const { supabase } = await requireAdmin();
    await putSetting(supabase, SENDER_KEY, { fromName, fromEmail, replyTo });
    return { ok: true, message: "Saved. Emails use these from now on." };
  } catch (err) {
    return failed(err);
  }
}
