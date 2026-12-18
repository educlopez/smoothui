"use client";
import PrintStack from "@repo/smoothui/components/print-stack";
import { GALLERY_ART as art } from "./shared/gallery-art";

const photos = [art.supper, art.poppyField, art.glacierFace, art.cinema];
export default function PrintStackDemo() {
  return <PrintStack images={photos} />;
}
