/* How big each logo in the home page's scrolling row is drawn.

   Every logo is sized against one box, LOGO_BOX: the space a logo gets in
   the row on a computer screen, in CSS pixels. A logo's `size` is its
   height as a share of the box's height, so 1 is as tall as the box and
   0.5 half as tall; its width follows its own shape. A logo "fits" when it
   fills the box one way (top to bottom, or side to side) without spilling
   out the other, and logos that fit look one size beside each other in
   the row, whatever size or shape their files were uploaded at.

   The website reads the same numbers (volley-site/lib/logos.js): keep the
   two in step. */

export const LOGO_BOX = { width: 160, height: 40 } as const;

// What a logo saved before sizing existed is drawn at: 28px tall, the
// row's old fixed height, so nothing moves until someone resizes it.
export const DEFAULT_LOGO_SIZE = 0.7;
export const MIN_LOGO_SIZE = 0.2;
export const MAX_LOGO_SIZE = 1.5;

export const clampLogoSize = (size: number) =>
  Math.round(Math.min(MAX_LOGO_SIZE, Math.max(MIN_LOGO_SIZE, size)) * 100) / 100;

export const logoSizeOf = (logo: { size?: number }) =>
  typeof logo.size === "number" && Number.isFinite(logo.size)
    ? clampLogoSize(logo.size)
    : DEFAULT_LOGO_SIZE;

/* The size that makes a picture of this shape fill the box: as tall as the
   box when it's narrower than the box's shape, as wide when it's wider.
   Works from the file's edges, so a logo with empty space around it inside
   its file comes out a little small; the slider settles that. */
export function fitLogoSize(width: number, height: number) {
  if (!width || !height) return DEFAULT_LOGO_SIZE;
  const boxShape = LOGO_BOX.width / LOGO_BOX.height;
  return clampLogoSize(Math.min(1, boxShape / (width / height)));
}

// A picture's own width and height, once it loads; null if it won't.
export function measureImage(src: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(img.naturalWidth && img.naturalHeight ? { width: img.naturalWidth, height: img.naturalHeight } : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
