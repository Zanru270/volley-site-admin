"use server";

import { requireAdmin } from "@/lib/auth";
import { putSetting } from "@/lib/settings";
import { failed, type Result } from "@/lib/result";
import { NOTIFY_KEYS, type NotifyKind, type NotifySettings } from "@/lib/notify-settings";

const EMAIL = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

/* Saves a page's "Email settings" panel (lib/notify-settings.ts). */
export async function saveNotifySettings(kind: NotifyKind, v: NotifySettings): Promise<Result> {
  if (!(kind in NOTIFY_KEYS)) return { ok: false, message: "Unknown page." };
  const emails = [...new Set(v.emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const bad = emails.find((e) => !EMAIL.test(e));
  if (bad) return { ok: false, message: `"${bad}" isn't an email address.` };
  try {
    const { supabase } = await requireAdmin();
    await putSetting(supabase, NOTIFY_KEYS[kind], { confirm: !!v.confirm, team: !!v.team, emails });
    return { ok: true, message: "Saved. New ones use these from now on." };
  } catch (err) {
    return failed(err);
  }
}
