"use server";

import { requireAdmin } from "@/lib/auth";
import { appSupabase } from "@/lib/appSupabase";
import { failed, type Result } from "@/lib/result";

/* A Contact form message's status (table contact_messages, in the Volley
   app's project: its migration 028): new, replied or closed. A mark for
   the team; nothing is emailed. */
const STATUSES = ["new", "replied", "closed"];

export async function setMessageStatus(id: string, status: string): Promise<Result> {
  if (!STATUSES.includes(status)) return { ok: false, message: "That isn't one of the choices." };
  try {
    await requireAdmin();
    const app = appSupabase();
    if (!app) return { ok: false, message: "The Volley app isn't connected." };
    const { data, error } = await app
      .from("contact_messages")
      .update({ status, handled_at: status === "new" ? null : new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, message: "Message not found." };
    return { ok: true, message: "Status updated." };
  } catch (err) {
    return failed(err);
  }
}
