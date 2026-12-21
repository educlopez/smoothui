export interface ParcelMark {
  /** Eye cutouts. Both blink about y=256. */
  eyes: readonly [string, string];
  /** Mouth cutout. Its default animation origin is near (248, 371). */
  mouth: string;
  /** Outer silhouette as an SVG path in a 512 × 512 viewBox. */
  silhouette: string;
}

export type ParcelSticker = "foil" | "none" | { text: string };

export interface ParcelBox {
  /** Short destination code on the shipping label. */
  code?: string;
  /** Defaults to the animated mascot. */
  front?: "mascot" | "label" | "plain";
  /** Sender printed on the shipping label. */
  label?: string;
  /** Angle-sensitive foil, a custom paper sticker, or no sticker. */
  sticker?: ParcelSticker;
}

export type ParcelRows = readonly (readonly ParcelBox[])[];

export const DEFAULT_CARTON = "#cf9769";
export const DEFAULT_CODES = ["MAD", "AMS", "TYO", "CPH"];
export const DEFAULT_INK = "#35241a";
export const DEFAULT_ROWS: ParcelRows = [4, 3, 2, 1].map((count, row) =>
  Array.from({ length: count }, (_, column) => {
    const front = (column + row * 2) % 3 === 1 ? "label" : "mascot";
    return {
      code: DEFAULT_CODES[(column + row) % DEFAULT_CODES.length],
      front,
      sticker: "foil",
    };
  }),
);

export function normalizeRows(rows: ParcelRows) {
  // Upper rows cannot overhang the row directly beneath them.
  let columns = 6;
  return rows
    .filter((row) => row.length)
    .slice(0, 6)
    .map((row) => {
      columns = Math.min(row.length, columns);
      return row.slice(0, columns);
    });
}

export function stickerOnFront(box: ParcelBox, row: number, rows: number) {
  return (
    typeof box.sticker === "object" || box.front === "label" || row === rows - 1
  );
}

// Canonical SmoothUI logomark, embedded so the registry item has no asset URL.
export const SMOOTHUI_MARK: ParcelMark = {
  eyes: [
    "M187.43 188.242C177.489 188.242 169.43 196.301 169.43 206.242V305.578C169.43 315.519 177.489 323.578 187.43 323.578H194.529C204.47 323.578 212.529 315.519 212.529 305.578V206.242C212.529 196.301 204.47 188.242 194.529 188.242H187.43Z",
    "M302.939 188.242C292.998 188.242 284.94 196.301 284.939 206.242V305.578C284.939 315.519 292.998 323.578 302.939 323.578H310.04C319.981 323.578 328.04 315.519 328.04 305.578V206.242C328.04 196.301 319.981 188.242 310.04 188.242H302.939Z",
  ],
  mouth:
    "M298.618 347.714C290.008 349.185 284.699 357.994 277.604 362.6C260.758 373.533 233.532 371.369 217.451 359.928C211.198 355.48 206.551 346.709 197.798 348.069C194.209 348.628 190.796 350.598 188.722 353.611C186.781 356.428 186.276 360.028 186.956 363.345C188.187 369.351 193.243 374.041 197.507 378.105C213.771 391.889 237.722 397.757 258.754 395.938C277.382 394.327 294.852 386.112 306.932 371.629C309.792 368.2 311.798 364.372 311.3 359.786C310.918 356.283 309.287 352.397 306.453 350.188C304.098 348.351 301.526 347.879 298.618 347.714Z",
  silhouette:
    "M329.205 6.05469C331.396 0.985458 337.281 -1.34888 342.351 0.84082L355.644 6.58301C356.018 6.74496 356.377 6.93032 356.722 7.13086L439.729 42.9902C444.799 45.1805 447.134 51.066 444.944 56.1357L439.202 69.4277C437.012 74.4976 431.126 76.8315 426.056 74.6416L351.12 42.2705L330.918 89.0332C376.141 114.344 408.567 159.794 416.052 213.239H429.756V278.752H397.765L397.27 282.408L386.144 369.047C383.266 392.108 380.937 415.238 377.957 438.284C376.66 448.318 375.865 459.058 373.398 468.858C372.384 471.375 371.168 473.657 369.527 475.817C353.072 497.475 312.68 504.556 287.003 508.111C273.789 510.037 260.45 510.964 247.098 510.888C217.287 510.485 162.338 502.749 138.37 484.41C133.049 480.338 128.118 475.314 126.057 468.793C124.143 462.739 123.772 455.672 122.899 449.391L117.649 411.719L99.9443 278.752H67.7119V213.239H80.5723C92.1014 130.913 162.808 67.5599 248.312 67.5596C266.066 67.5596 283.183 70.2933 299.265 75.3594L329.205 6.05469Z",
};
