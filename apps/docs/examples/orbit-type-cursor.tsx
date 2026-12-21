"use client";
import OrbitTypeCursor from "@repo/smoothui/components/orbit-type-cursor";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function OrbitTypeCursorDemo() {
  return (
    <OrbitTypeCursor
      resting
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
      label="EXPLORE THE CANYON · EXPLORE ·"
    >
      <Image
        unoptimized
        fill
        {...art.inkTide}
        alt={art.inkTide.alt}
        className="size-full object-cover brightness-75"
      />
    </OrbitTypeCursor>
  );
}
