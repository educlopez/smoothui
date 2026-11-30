"use client";

import CursorImageTrail from "@repo/smoothui/components/cursor-image-trail";

import { GALLERY_ART } from "./shared/gallery-art";

const trailImages = [
  GALLERY_ART.alpine,
  GALLERY_ART.cinema,
  GALLERY_ART.dawn,
  GALLERY_ART.canyon,
];

export default function CursorImageTrailDemo() {
  return (
    <CursorImageTrail
      className="flex h-80 w-full items-center justify-center rounded-2xl border border-foreground/10 bg-background"
      images={trailImages}
    >
      <span className="sr-only">
        Move the pointer to reveal the photographs.
      </span>
    </CursorImageTrail>
  );
}
