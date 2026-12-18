"use client";
import InkInvertCursor from "@repo/smoothui/components/ink-invert-cursor";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function InkInvertCursorDemo() {
  return (
    <InkInvertCursor
      resting
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
    >
      <Image
        unoptimized
        fill
        {...art.waterfall}
        alt={art.waterfall.alt}
        className="size-full object-cover"
      />
    </InkInvertCursor>
  );
}
