"use client";

import type { CoverflowCarouselItem } from "@repo/smoothui/components/coverflow-carousel";
import CoverflowCarousel from "@repo/smoothui/components/coverflow-carousel";

import { SATURATED_ACRYLIC as art } from "./shared/demo-art";

const ART = [art[0], art[8], art[4], art[6], art[9]];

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
