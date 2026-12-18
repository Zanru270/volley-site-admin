"use client";

/* eslint-disable @next/next/no-img-element -- the website's own logos */
import { useState, type ReactNode } from "react";
import { button, Field, inputClass, labelClass, press, tab, tabs, textareaClass, Toggle } from "@/components/ui";
import { Maximize2, Scan } from "lucide-react";
import LogoSizeModal from "@/components/LogoSizeModal";
import { DEFAULT_LOGO_SIZE, fitLogoSize, measureImage } from "@/lib/logoSize";
import { RowControls, StringList } from "@/components/forms";
import CollapsibleList from "@/components/CollapsibleList";
import Sortable from "@/components/Sortable";
import ImageUploader from "@/components/ImageUploader";
import ColourPicker from "@/components/ColourPicker";
import { BANNER_COLOUR, BANNER_TEXT_COLOUR, siteAsset, TOP_COLOUR_SWATCHES } from "@/lib/site";
import type { Banner, HighlightCard, HomePage, Review } from "@/lib/types";

/* The home page's field editors, shared by its two views: the live editor's
   cards (HomeLiveEditor.tsx) and its form view (HomeForm.tsx). Each takes a
   value and reports the changed one; nothing here saves. */

export function Text({
  label,
  hint,
  value,
  onChange,
}: {
  label: ReactNode;
  hint?: ReactNode;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </Field>
  );
}

export function Area({
  label,
  hint,
  value,
  onChange,
  rows = 3,
}: {
  label: ReactNode;
  hint?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={textareaClass}
      />
    </Field>
  );
}

type Logo = HomePage["welcome"]["logos"][number];

/* The scrolling row of logos: a name each, reorder, remove, and an upload
   that adds one to the end. `onAdd` is separate from `onChange` because an
   upload finishes later, when `logos` here may be out of date.

   Each logo has its own size (lib/logoSize.ts), so they match in the row
   however they were uploaded: a click on one opens LogoSizeModal to fit it
   to the box, and a new upload starts out fitted. */
export function LogosList({
  logos,
  onChange,
  onAdd,
}: {
  logos: Logo[];
  onChange: (logos: Logo[]) => void;
  onAdd: (logo: Logo) => void;
}) {
  // Which logo's size is being set, by position.
  const [sizing, setSizing] = useState<number | null>(null);
  const [fitting, setFitting] = useState(false);

  const fitAll = async () => {
    setFitting(true);
    const shapes = await Promise.all(logos.map((logo) => measureImage(siteAsset(logo.src))));
    setFitting(false);
    onChange(logos.map((logo, i) => (shapes[i] ? { ...logo, size: fitLogoSize(shapes[i].width, shapes[i].height) } : logo)));
  };

  return (
    <div className="space-y-3">
      <span className={labelClass}>Logos</span>
      <p className="text-xs text-ink/50">
        The row that scrolls across the screen, in this order. Upload an SVG, or a PNG with a
        transparent background; the site shows them in grey. Click a logo to set its size.
      </p>
      <Sortable items={logos} onChange={onChange} className="space-y-3" itemClassName="flex items-center gap-3 rounded-lg">
        {(logo, sort) => (
          <>
            <button
              type="button"
              onClick={() => setSizing(sort.index)}
              aria-label={`Logo ${sort.index + 1}: set its size`}
              title="Set its size"
              className={`group relative flex h-11 w-28 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-ink/10 bg-bone/60 px-3 hover:border-ink/40 ${press}`}
            >
              <img src={siteAsset(logo.src)} alt="" className="max-h-6 max-w-full object-contain grayscale" />
              <span className="absolute -top-1.5 -right-1.5 hidden size-5 items-center justify-center rounded-full bg-ink text-bone group-hover:flex group-focus-visible:flex">
                <Maximize2 className="size-3" />
              </span>
            </button>
            <input
              value={logo.alt}
              placeholder="Whose logo it is, e.g. VISI (optional)"
              aria-label={`Logo ${sort.index + 1}: name`}
              onChange={(e) =>
                onChange(logos.map((old, j) => (j === sort.index ? { ...old, alt: e.target.value } : old)))
              }
              className={inputClass}
            />
            <RowControls {...sort.row} onRemove={sort.remove} removeLabel="Remove logo" />
          </>
        )}
      </Sortable>
      {logos.length > 1 && (
        <button type="button" onClick={fitAll} disabled={fitting} className={button.ghost}>
          <Scan className="size-4" />
          {fitting ? "Fitting…" : "Fit every logo to the box"}
        </button>
      )}
      {/* An empty uploader: each logo uploaded joins the end of the row,
          already fitted to the box. */}
      <ImageUploader
        value={null}
        onChange={async (src) => {
          if (!src) return;
          const shape = await measureImage(siteAsset(src));
          onAdd({ src, alt: "", size: shape ? fitLogoSize(shape.width, shape.height) : DEFAULT_LOGO_SIZE });
        }}
        preset="logo"
        label="Add a logo"
        folder="logos"
      />
      {sizing !== null && logos[sizing] && (
        <LogoSizeModal
          logos={logos}
          index={sizing}
          onCancel={() => setSizing(null)}
          onDone={(size) => {
            onChange(logos.map((old, j) => (j === sizing ? { ...old, size } : old)));
            setSizing(null);
          }}
        />
      )}
    </div>
  );
}

// The resident reviews: quote and name each, with add, reorder and remove.
export function ReviewsList({
  items,
  onChange,
}: {
  items: Review[];
  onChange: (items: Review[]) => void;
}) {
  return (
    <div className="space-y-3">
      <span className={labelClass}>Reviews</span>
      <CollapsibleList
        items={items}
        onChange={onChange}
        title={(review) => review.name}
        untitled="New review"
        summary={(review) => (review.quote ? `“${review.quote.slice(0, 40)}${review.quote.length > 40 ? "…" : ""}”` : null)}
        make={() => ({ quote: "", name: "" })}
        addLabel="Add a review"
        removeLabel="Remove review"
      >
        {(review, setReview) => (
          <>
            <Area
              label="Quote"
              hint="Without quotation marks: the site adds them."
              rows={4}
              value={review.quote}
              onChange={(quote) => setReview({ ...review, quote })}
            />
            <Text label="Name" value={review.name} onChange={(name) => setReview({ ...review, name })} />
          </>
        )}
      </CollapsibleList>
    </div>
  );
}

type Highlights = HomePage["highlights"];
type HighlightTab = "amenities" | "included";

// The Highlights section's cards, a tab at a time, as the site's toggle has them.
export function HighlightTabs({
  highlights,
  onChange,
}: {
  highlights: Highlights;
  onChange: (patch: Partial<Highlights>) => void;
}) {
  const [active, setActive] = useState<HighlightTab>("amenities");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={labelClass}>Cards</span>
        <div className={tabs}>
          <button type="button" onClick={() => setActive("amenities")} className={tab(active === "amenities")}>
            Amenities and services ({highlights.amenities.length})
          </button>
          <button type="button" onClick={() => setActive("included")} className={tab(active === "included")}>
            Included in my rent ({highlights.included.length})
          </button>
        </div>
      </div>
      <p className="text-xs text-ink/50">Click a card to edit it. The site numbers them in this order.</p>
      <HighlightCards key={active} cards={highlights[active]} onChange={(cards) => onChange({ [active]: cards })} />
    </div>
  );
}

// One tab's highlight cards, in the shared list: a row each, opening to its fields.
function HighlightCards({
  cards,
  onChange,
}: {
  cards: HighlightCard[];
  onChange: (cards: HighlightCard[]) => void;
}) {
  return (
    <CollapsibleList
      items={cards}
      onChange={onChange}
      title={(card) => card.title}
      untitled="New card"
      make={() => ({ title: "", note: "", description: [], items: [] })}
      addLabel="Add a card"
      removeLabel="Remove card"
    >
      {(card, setCard) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Text label="Title" hint="Shown in capitals." value={card.title} onChange={(title) => setCard({ ...card, title })} />
            <Text
              label="Small print"
              hint="Optional, under the title."
              value={card.note}
              onChange={(note) => setCard({ ...card, note })}
            />
          </div>
          <div className="space-y-1.5">
            <span className={labelClass}>Paragraphs</span>
            <StringList
              values={card.description}
              onChange={(description) => setCard({ ...card, description })}
              addLabel="Add a paragraph"
              multiline
            />
          </div>
          <div className="space-y-1.5">
            <span className={labelClass}>Bullet list</span>
            <StringList values={card.items} onChange={(items) => setCard({ ...card, items })} addLabel="Add a bullet" />
          </div>
        </>
      )}
    </CollapsibleList>
  );
}

/* The banner as it'll look, in its two colours (`fallback`s for whichever
   it doesn't set): its wording on one line, the link underlined. */
export function BannerSample({ banner, fallback = {} }: { banner: Banner; fallback?: Partial<Pick<Banner, "colour" | "textColour">> }) {
  return (
    <div
      className="truncate rounded-lg border border-ink/10 px-3 py-3 text-center text-xs font-semibold"
      style={{
        backgroundColor: banner.colour || fallback.colour || BANNER_COLOUR,
        color: banner.textColour || fallback.textColour || BANNER_TEXT_COLOUR,
      }}
    >
      {banner.text || "The banner's wording"}
      {banner.linkText && <span className="font-light underline underline-offset-3">{banner.linkText}</span>}
      {banner.after && <span className="font-light">{banner.after}</span>}
    </div>
  );
}

/* The announcement banner: on or off, then its three pieces of wording and
   the link, then its colour. A building's own banner (TopFields.tsx in
   buildings) has its colour picked apart: `colour` false leaves it out, and
   `showHint` says what switching it off hides. */
export function BannerFields({
  banner,
  onChange,
  colour = true,
  showHint = "Off hides it on every page until it's turned back on.",
}: {
  banner: Banner;
  onChange: (patch: Partial<Banner>) => void;
  colour?: boolean;
  showHint?: string;
}) {
  return (
    <div className="space-y-5">
      <Toggle
        checked={banner.enabled}
        onChange={(enabled) => onChange({ enabled })}
        label="Show the banner"
        description={showHint}
      />
      <div className="space-y-5 border-t border-ink/10 pt-5">
        <Text
          label="Bold text"
          hint="Shown first. End it with a space if the link follows."
          value={banner.text}
          onChange={(text) => onChange({ text })}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Text
            label="Link text"
            hint="Underlined. Leave empty for no link."
            value={banner.linkText}
            onChange={(linkText) => onChange({ linkText })}
          />
          <Text
            label="Link goes to"
            hint="/apply opens the waitlist, /book-a-tour the tour booking."
            value={banner.linkHref}
            onChange={(linkHref) => onChange({ linkHref })}
          />
        </div>
        <Text label="Text after the link" value={banner.after} onChange={(after) => onChange({ after })} />
      </div>
      {colour && (
        <div className="space-y-5 border-t border-ink/10 pt-5">
          <BannerSample banner={banner} />
          <ColourPicker
            label="Colour"
            hint="Its background on every page. A building can pick its own in its editor."
            value={banner.colour ?? ""}
            fallback={BANNER_COLOUR}
            onChange={(colour) => onChange({ colour })}
            swatches={TOP_COLOUR_SWATCHES}
          />
          <div className="border-t border-ink/10 pt-5">
            <ColourPicker
              label="Text colour"
              hint="Its wording and link on every page. A building can pick its own in its editor."
              value={banner.textColour ?? ""}
              fallback={BANNER_TEXT_COLOUR}
              onChange={(textColour) => onChange({ textColour })}
              swatches={TOP_COLOUR_SWATCHES}
            />
          </div>
        </div>
      )}
    </div>
  );
}
