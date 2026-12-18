import PinGallery from "@repo/smoothui/components/pin-gallery";
import { natureScene } from "@smoothui/data/scenes";

const items = [
  ["summit-clouds", "arch"],
  ["mist-waterfall", "oval"],
  ["glacial-lagoon", "coin"],
  ["terracotta-dunes", "scallop"],
  ["winter-river", "square"],
] as const;
export default function PinGalleryDemo() {
  return (
    <PinGallery
      items={items.map(([id, style]) => {
        const photo = natureScene(id);
        return { caption: photo.title ?? photo.alt, id, src: photo.src, style };
      })}
    />
  );
}
