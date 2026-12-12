"use client";
import LoupeCaption from "@repo/smoothui/components/loupe-caption";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function LoupeCaptionDemo() {
  return (
    <LoupeCaption
      resting
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
      label="After hours"
      preview={art.supper.src}
    >
      <Image
        unoptimized
        fill
        {...art.cinema}
        alt={art.cinema.alt}
        className="size-full object-cover"
      />
    </LoupeCaption>
  );
}
