"use client";
import PrismReel from "@repo/smoothui/components/prism-reel";
import { GALLERY_ART as art } from "./shared/gallery-art";

const photos = [
  { ...art.waterfall, caption: "Cascade" },
  { ...art.glacier, caption: "Frost" },
  { ...art.dawn, caption: "Haze" },
  { ...art.terracotta, caption: "Clay" },
  { ...art.river, caption: "Current" },
  { ...art.cove, caption: "Cove" },
  { ...art.forest, caption: "Canopy" },
  { ...art.terraces, caption: "Harvest" },
  { ...art.alpine, caption: "Ridge" },
  { ...art.coast, caption: "Basalt" },
  { ...art.winter, caption: "Stillwater" },
  { ...art.summit, caption: "Breeze" },
  { ...art.cinema, caption: "Dusk" },
  { ...art.supper, caption: "Midnight" },
];
export default function PrismReelDemo() {
  return <PrismReel images={photos} />;
}
