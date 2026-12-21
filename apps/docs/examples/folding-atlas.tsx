"use client";
import FoldingAtlas from "@repo/smoothui/components/folding-atlas";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function FoldingAtlasDemo() {
  return (
    <div className="grid min-h-72 w-full grid-cols-[minmax(0,1fr)] place-items-center px-6">
      <FoldingAtlas aria-label="Unfold map" src={art.goldenHeadland.src} />
    </div>
  );
}
