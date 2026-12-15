import PinGallery from "@repo/smoothui/components/pin-gallery";

const items = [
  ["Alpine Dawn", "alpine-dawn", "arch"],
  ["Forest Canopy", "emerald-forest", "oval"],
  ["Glacial Water", "glacial-lagoon", "coin"],
  ["Terracotta Dunes", "terracotta-dunes", "scallop"],
  ["Tidal Cove", "tidal-cove", "square"],
] as const;
export default function PinGalleryDemo() {
  return (
    <PinGallery
      items={items.map(([caption, id, style]) => ({
        caption,
        id,
        src: `/examples/gallery-art/${id}.webp`,
        style,
      }))}
    />
  );
}
