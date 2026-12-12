"use client";
import OrbitalPrints from "@repo/smoothui/components/orbital-prints";
import { GALLERY_ART } from "./shared/gallery-art";
export default function OrbitalPrintsDemo() {
  return <OrbitalPrints images={Object.values(GALLERY_ART)} />;
}
