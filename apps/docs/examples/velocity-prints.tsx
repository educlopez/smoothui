import VelocityPrints, {
  type VelocityPrint,
} from "@repo/smoothui/components/velocity-prints";

const layouts = [
  ["mirrored-peak", "Mountain mirrored in a lake", 9, 3, 26, 1.35],
  ["striated-dunes", "Ridges in golden sand", 49, 5, 15, 0.9],
  ["glacier-face", "A glacier wall and its reflection", 64, 15, 28, 1.2],
  ["cloud-forest", "Mist above a forested river", 23, 24, 21, 0.84],
  ["shore-foam", "White foam around coastal stones", 5, 38, 31, 1.4],
  ["poppy-field", "Scarlet poppies in a field", 56, 38, 25, 0.9],
  ["turquoise-falls", "Waterfalls over layered rock", 30, 52, 18, 1.1],
  ["golden-meadow", "Wildflowers in evening light", 68, 61, 25, 1.25],
  ["coastal-curve", "A forested coastline from above", 9, 67, 25, 0.95],
  [
    "golden-headland",
    "Sunlight falling on a coastal headland",
    43,
    74,
    26,
    1.3,
  ],
  ["winter-cascade", "A waterfall in a winter river", 25, 88, 19, 1.2],
  ["rose-ice", "Icebergs under a pink sky", 70, 87, 22, 1.1],
] as const;

const images: VelocityPrint[] = layouts.map(
  ([id, alt, x, y, width, aspectRatio]) => ({
    alt,
    aspectRatio,
    id,
    src: `/examples/gallery-art/${id}.webp`,
    width,
    x,
    y,
  }),
);

export default function VelocityPrintsDemo() {
  return <VelocityPrints label="Landscape prints" photos={images} />;
}
