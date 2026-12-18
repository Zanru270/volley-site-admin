"use client";

/* eslint-disable @next/next/no-img-element -- the website's own logos */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, Scan, X } from "lucide-react";
import { button, iconButton } from "@/components/ui";
import { siteAsset } from "@/lib/site";
import {
  clampLogoSize,
  fitLogoSize,
  LOGO_BOX,
  logoSizeOf,
  MAX_LOGO_SIZE,
  measureImage,
  MIN_LOGO_SIZE,
} from "@/lib/logoSize";

type Logo = { src: string; alt: string; size?: number };

// The box is drawn at twice the website's size, so there's room to judge it.
const ZOOM = 2;

/* Sizing one logo in the scrolling row: the logo over a dashed box drawn
   to the website's scale, a slider to grow or shrink it until it fits, and
   the whole row underneath at its real size, this logo with its new size.
   Nothing saves here: Done hands the size back to the editor's draft. */
export default function LogoSizeModal({
  logos,
  index,
  onDone,
  onCancel,
}: {
  logos: Logo[];
  index: number;
  onDone: (size: number) => void;
  onCancel: () => void;
}) {
  const logo = logos[index];
  const [size, setSize] = useState(() => logoSizeOf(logo));
  // The file's own shape, for "Fit to the box".
  const [shape, setShape] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    let live = true;
    measureImage(siteAsset(logo.src)).then((s) => live && setShape(s));
    return () => {
      live = false;
    };
  }, [logo.src]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const nudge = (by: number) => setSize((s) => clampLogoSize(s + by));
  const boxW = LOGO_BOX.width * ZOOM;
  const boxH = LOGO_BOX.height * ZOOM;

  return createPortal(
    <div className="fixed inset-0 z-120 overflow-y-auto">
      <div className="fixed inset-0 bg-ink/60 animate-in fade-in duration-300" onClick={onCancel} />

      <div className="pointer-events-none relative flex min-h-full items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logo-size-title"
          className="pointer-events-auto relative w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-2xl animate-in zoom-in-95 duration-200"
        >
          <div className="flex items-start justify-between gap-4 px-4 pt-4 pb-4 sm:px-6 sm:pt-6">
            <div>
              <h3 id="logo-size-title" className="text-lg font-medium text-ink">
                Logo size{logo.alt ? `: ${logo.alt}` : ""}
              </h3>
              <p className="mt-1 text-sm text-ink/55">
                Make the logo fill the dashed box, from its top to its bottom or from side to side,
                without going over. Logos sized this way all look the same size on the website.
              </p>
            </div>
            <button type="button" onClick={onCancel} aria-label="Close" className="cursor-pointer p-1 text-ink/40 transition-colors hover:text-ink">
              <X className="size-5" />
            </button>
          </div>

          {/* The box, twice the website's size. The logo sits centred on it
              and may spill past it, so it's clear when it's too big. */}
          <div className="mx-4 flex items-center justify-center overflow-hidden rounded-lg bg-bone sm:mx-6" style={{ height: boxH * MAX_LOGO_SIZE + 32 }}>
            <div className="relative flex items-center justify-center" style={{ width: boxW, height: boxH }}>
              <div aria-hidden="true" className="absolute inset-0 rounded-[2px] border-2 border-dashed border-brick/60" />
              <img
                src={siteAsset(logo.src)}
                alt=""
                style={{ height: boxH * size }}
                className="relative w-auto max-w-none grayscale opacity-80"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex flex-1 items-center gap-2">
              <span className="text-sm text-ink/65">Size</span>
              <button type="button" onClick={() => nudge(-0.01)} aria-label="Smaller" className={iconButton}>
                <Minus className="size-4" />
              </button>
              <input
                type="range"
                min={MIN_LOGO_SIZE}
                max={MAX_LOGO_SIZE}
                step={0.01}
                value={size}
                onChange={(e) => setSize(clampLogoSize(Number(e.target.value)))}
                aria-label="Logo size"
                className="flex-1 cursor-pointer accent-ink"
              />
              <button type="button" onClick={() => nudge(0.01)} aria-label="Bigger" className={iconButton}>
                <Plus className="size-4" />
              </button>
              <span className="w-12 text-right text-sm tabular-nums text-ink/65">{Math.round(size * 100)}%</span>
            </div>
            <button
              type="button"
              disabled={!shape}
              onClick={() => shape && setSize(fitLogoSize(shape.width, shape.height))}
              className={button.secondary}
            >
              <Scan className="size-4" />
              Fit to the box
            </button>
          </div>

          {/* The row as the website draws it on a computer, at real size. */}
          <div className="px-4 pb-4 sm:px-6">
            <p className="mb-2 text-xs text-ink/55">On the website</p>
            <div className="flex items-center gap-10 overflow-x-auto rounded-lg bg-bone px-6 py-5">
              {logos.map((other, j) => (
                <img
                  key={`${other.src}-${j}`}
                  src={siteAsset(other.src)}
                  alt=""
                  style={{ height: LOGO_BOX.height * (j === index ? size : logoSizeOf(other)) }}
                  className={`w-auto max-w-none shrink-0 grayscale ${j === index ? "opacity-100" : "opacity-50"}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-ink/8 bg-bone/30 px-4 py-4 sm:px-6">
            <button type="button" onClick={onCancel} className={button.secondary}>
              Cancel
            </button>
            <button type="button" onClick={() => onDone(size)} className={button.primary}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
