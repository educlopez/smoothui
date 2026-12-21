"use client";

import CursorImageTrail from "@repo/smoothui/components/cursor-image-trail";

import Image from "next/image";
import { GALLERY_ART } from "./shared/gallery-art";

const trailImages = [
  GALLERY_ART.sapphireLake,
  GALLERY_ART.cinema,
  GALLERY_ART.dawn,
  GALLERY_ART.turquoiseFalls,
];

export const fullCanvas = true;

export default function CursorImageTrailDemo() {
  return (
    <CursorImageTrail
      className="grid h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 min-h-64 w-full place-items-center"
      images={trailImages}
    >
      <Image
        alt={GALLERY_ART.sapphireLake.alt}
        className="aspect-[3/2] w-[min(60%,18rem)] rounded-2xl object-cover"
        height={192}
        loading="eager"
        src={GALLERY_ART.sapphireLake.src}
        width={288}
      />
    </CursorImageTrail>
  );
}
