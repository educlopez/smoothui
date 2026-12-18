"use client";

import type { OrbitalImageWheelItem } from "@repo/smoothui/components/orbital-image-wheel";
import OrbitalImageWheel from "@repo/smoothui/components/orbital-image-wheel";
import { GALLERY_ART } from "./shared/gallery-art";

const MOTIFS = [
  "alpine",
  "forest",
  "coast",
  "glacier",
  "terraces",
  "terracotta",
  "winter",
  "river",
] as const;

const items: OrbitalImageWheelItem[] = MOTIFS.map((id) => ({
  alt: GALLERY_ART[id].alt,
  id,
  image: GALLERY_ART[id].src,
  label: id,
}));

export default function OrbitalImageWheelDemo() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-4 py-8">
      <OrbitalImageWheel autoRotate autoRotateSpeed={10} items={items} snap />
    </div>
  );
}
