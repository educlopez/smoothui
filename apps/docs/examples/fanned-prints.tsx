"use client";
import FannedPrints from "@repo/smoothui/components/fanned-prints";
import { GALLERY_ART as art } from "./shared/gallery-art";

const photos = [art.dawn, art.forest, art.cove, art.coast, art.alpine];
export default function FannedPrintsDemo() {
  return (
    <FannedPrints
      aria-label="Landscape prints"
      className="mx-auto"
      images={photos}
      role="group"
    />
  );
}
