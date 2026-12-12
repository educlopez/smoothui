"use client";
import FlexReel from "@repo/smoothui/components/flex-reel";
import { GALLERY_ART as art } from "./shared/gallery-art";

const photos = [art.dawn, art.forest, art.canyon, art.coast, art.alpine];
export default function FlexReelDemo() {
  return <FlexReel images={photos} />;
}
