"use client";
import ShutterPrint from "@repo/smoothui/components/shutter-print";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function ShutterPrintDemo() {
  return (
    <ShutterPrint
      aria-label="Flip print"
      src={art.goldenMeadow.src}
      back={art.shoreFoam.src}
    />
  );
}
