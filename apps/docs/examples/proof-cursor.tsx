"use client";
import ProofCursor from "@repo/smoothui/components/proof-cursor";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function ProofCursorDemo() {
  return (
    <ProofCursor
      resting
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
      preview={art.inkTide.src}
    >
      <Image
        unoptimized
        fill
        {...art.inkTide}
        alt={art.inkTide.alt}
        className="size-full object-cover grayscale"
      />
    </ProofCursor>
  );
}
