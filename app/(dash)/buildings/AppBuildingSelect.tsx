"use client";

import { useEffect, useState, useTransition } from "react";
import CustomSelect from "@/components/CustomSelect";
import { useToast } from "@/components/ToastProvider";
import { getAppBuildingLink, saveAppBuilding, type AppBuildingLink } from "./actions";

const NONE = "";

/* "Volley app building": which of the Volley app's buildings this one is,
   so the two systems agree on it by id, not by name (a renamed building
   still matches). Loads its own choices from the app; saved the moment
   one's picked, on its own, as the visibility is. Not linked yet, it
   suggests the app building whose name looks like it. */
export default function AppBuildingSelect({ slug }: { slug: string }) {
  const toast = useToast();
  const [link, setLink] = useState<AppBuildingLink | null>(null);
  const [value, setValue] = useState(NONE);
  const [pending, start] = useTransition();

  useEffect(() => {
    let current = true;
    getAppBuildingLink(slug).then(
      (result) => {
        if (!current) return;
        setLink(result);
        if (result.ok) setValue(result.current ?? NONE);
      },
      (err: Error) => current && setLink({ ok: false, message: err.message }),
    );
    return () => {
      current = false;
    };
  }, [slug]);

  const pick = (next: string) => {
    if (next === value) return;
    const before = value;
    setValue(next);
    start(async () => {
      try {
        const result = await saveAppBuilding(slug, next || null);
        if (!result.ok) setValue(before);
        toast.result(result);
      } catch (err) {
        setValue(before);
        toast.error("Not saved", (err as Error).message);
      }
    });
  };

  if (!link) return <p className="text-xs text-ink/45">Volley app building: loading…</p>;
  if (!link.ok) return <p className="text-xs text-ink/50">Volley app building: {link.message}</p>;
  const guess = !value && link.guess ? link.options.find((o) => o.id === link.guess) : null;
  return (
    <div>
      <CustomSelect
        label="Volley app building"
        value={value}
        onChange={pick}
        disabled={pending}
        options={[{ value: NONE, label: "Not linked" }, ...link.options.map((o) => ({ value: o.id, label: o.name }))]}
      />
      <span className="mt-1.5 block text-xs text-ink/50">
        {guess ? (
          <>
            Looks like{" "}
            <button type="button" onClick={() => pick(guess.id)} className="cursor-pointer underline underline-offset-2 hover:text-ink">
              {guess.name}
            </button>
            . Saves as soon as it&rsquo;s picked.
          </>
        ) : (
          "Which building this is in the Volley app. Saves as soon as it’s picked."
        )}
      </span>
    </div>
  );
}
