"use client";
import FoldingAtlas from "@repo/smoothui/components/folding-atlas";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function FoldingAtlasDemo() {
  return (
    <FoldingAtlas
      aria-label="Unfold map"
      defaultPressed
      src={art.estuary.src}
    />
  );
}
