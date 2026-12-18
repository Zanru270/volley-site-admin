import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { appSupabase } from "@/lib/appSupabase";
import { buildingName } from "@/lib/site";

/* The website's buildings are the one list of buildings. The Volley app
   keeps its own `buildings` table (its units, residents, laundry machines
   and so on point at it), so this copies the website's into it: one row
   per website building, matched on the slug ("baileys"), which never
   changes, with the name as the website shows it ("Baileys"). A building
   already there keeps its id, so nothing in the app pointing at it moves.

   Run after any change to the buildings here (added, renamed). It never
   deletes an app building: one the website doesn't have is left as it is.
   Returns a warning for the toast, or "" when it's done or the app isn't
   connected. */
export async function syncAppBuildings(supabase: SupabaseClient): Promise<string> {
  const app = appSupabase();
  if (!app) return "";
  try {
    const { data, error } = await supabase.from("locations").select("slug, name");
    if (error) throw error;
    const rows = (data ?? []).map((l) => ({ slug: l.slug as string, name: buildingName(l).replace(/^Volley /, "") }));
    if (!rows.length) return "";
    const { error: upsertError } = await app.from("buildings").upsert(rows, { onConflict: "slug" });
    if (upsertError) throw upsertError;
    return "";
  } catch (err) {
    console.error("[syncAppBuildings]", (err as Error).message);
    return ` The Volley app's list of buildings couldn't be updated (${(err as Error).message}); it's tried again on the next save.`;
  }
}
