"use client";

import type { CoverflowCarouselItem } from "@repo/smoothui/components/coverflow-carousel";
import CoverflowCarousel from "@repo/smoothui/components/coverflow-carousel";

import { GALLERY_ART } from "./shared/gallery-art";

const ART = [
  GALLERY_ART.terraces,
  GALLERY_ART.cove,
  GALLERY_ART.glacier,
  GALLERY_ART.terracotta,
  GALLERY_ART.forest,
];

const items: CoverflowCarouselItem[] = ART.map(({ alt, src }) => ({
  alt,
  id: src,
  image: src,
}));

export default function CoverflowCarouselDemo() {
  return (
    <div className="w-full min-w-0 px-1 py-5">
      <CoverflowCarousel items={items} loop />
    </div>
  );
}
