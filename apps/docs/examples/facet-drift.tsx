"use client";
import FacetDrift from "@repo/smoothui/components/facet-drift";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function FacetDriftDemo() {
  return (
    <FacetDrift className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl">
      <Image
        src={art.terracotta.src}
        alt={art.terracotta.alt}
        width={1200}
        height={800}
        unoptimized
        draggable={false}
        className="size-full select-none object-cover"
      />
    </FacetDrift>
  );
}
