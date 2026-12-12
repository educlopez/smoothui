"use client";
import SurveyCursor from "@repo/smoothui/components/survey-cursor";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function SurveyCursorDemo() {
  return (
    <SurveyCursor
      resting
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
    >
      <Image
        unoptimized
        fill
        {...art.estuary}
        alt={art.estuary.alt}
        className="size-full object-cover"
      />
    </SurveyCursor>
  );
}
