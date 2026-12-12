"use client";
import PrismReel from "@repo/smoothui/components/prism-reel";
import { GALLERY_ART as art } from "./shared/gallery-art";

const photos = [
  { ...art.canyon, caption: "Sienna" },
  { ...art.glacier, caption: "Frost" },
  { ...art.dawn, caption: "Haze" },
  { ...art.terracotta, caption: "Clay" },
  { ...art.river, caption: "Current" },
  { ...art.cove, caption: "Cove" },
  { ...art.forest, caption: "Canopy" },
  { ...art.terraces, caption: "Harvest" },
  { ...art.alpine, caption: "Ridge" },
  { ...art.coast, caption: "Basalt" },
  { ...art.meadow, caption: "Bloom" },
  { ...art.estuary, caption: "Delta" },
  { ...art.dunes, caption: "Blush" },
  { ...art.wind, caption: "Breeze" },
  { ...art.cinema, caption: "Dusk" },
  { ...art.supper, caption: "Midnight" },
];
export default function PrismReelDemo() {
  return <PrismReel images={photos} />;
}
