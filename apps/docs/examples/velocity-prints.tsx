import VelocityPrints, {
  type VelocityPrint,
} from "@repo/smoothui/components/velocity-prints";

const layouts = [
  ["alpine-dawn", "First light over the Alps", 9, 3, 26, 1.35],
  ["terracotta-dunes", "Terracotta dunes", 49, 5, 15, 0.9],
  ["glacial-lagoon", "Ice floating in a lagoon", 64, 15, 28, 1.2],
  ["emerald-forest", "Dense canopy above a valley", 23, 24, 21, 0.84],
  ["volcanic-coast", "Waves on a volcanic coast", 5, 38, 31, 1.4],
  ["emerald-terraces", "Terraces striped in green", 56, 38, 25, 0.9],
  ["turquoise-canyon", "Turquoise water in a canyon", 30, 52, 18, 1.1],
  ["sunrise-yoga", "Soft sunrise in the mountains", 68, 61, 25, 1.25],
  ["tidal-cove", "An inlet seen from above", 9, 67, 25, 0.95],
  ["dawn-patrol", "Sun on a quiet bay", 43, 74, 26, 1.3],
  ["current-oxbow", "A winding river", 25, 88, 19, 1.2],
  ["current-campagna", "Fields seen from above", 70, 87, 22, 1.1],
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
  })
);

export default function VelocityPrintsDemo() {
  return <VelocityPrints label="Landscape prints" photos={images} />;
}
