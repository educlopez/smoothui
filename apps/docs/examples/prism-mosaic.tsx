import PrismMosaic, {
  type PrismTile,
} from "@repo/smoothui/components/prism-mosaic";

const grid = [
  ["glacial-lagoon", "Ice on a glacial lagoon", 3, 25, 21, 1.15],
  ["emerald-forest", "Forest canopy", 27, 16, 12, 0.94],
  ["winter-river", "Snowy river", 45, 28, 12, 1.1],
  ["alpine-dawn", "Alpine slopes under a mauve sky", 61, 8, 21, 1.22],
  ["red-escarpment", "Red escarpment", 74, 34, 24, 1.24],
  ["tidal-cove", "An ocean inlet", 31, 48, 23, 1.18],
  ["turquoise-canyon", "Turquoise river", 61, 50, 11, 0.9],
  ["summit-clouds", "Cloudbreak summit", 12, 65, 16, 1.06],
  ["ink-tide", "Ink tide", 42, 75, 12, 1.13],
  ["emerald-terraces", "Terraced hillside", 75, 68, 20, 1.16],
  ["alpine-dawn", "Mountain ridge", 7, 48, 8, 0.86],
  ["mist-waterfall", "Mountain waterfall", 3, 82, 9, 0.95],
  ["glacial-lagoon", "Reflections on the water", 67, 82, 8, 1.16],
  ["emerald-terraces", "Green fields", 86, 11, 9, 1.1],
] as const;

const tiles: PrismTile[] = grid.map(
  ([image, alt, x, y, width, aspectRatio], index) => ({
    alt,
    aspectRatio,
    id: `${image}-${index}`,
    src: `/examples/gallery-art/${image}.webp`,
    width,
    x,
    y,
  }),
);

export default function PrismMosaicDemo() {
  return <PrismMosaic tiles={tiles} />;
}
