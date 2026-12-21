"use client";
import SlideVault from "@repo/smoothui/components/slide-vault";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function SlideVaultDemo() {
  return (
    <SlideVault
      aria-label="Change slide"
      src={art.autumnPath.src}
      back={art.shoreFoam.src}
    />
  );
}
