"use client";
import FlexReel from "@repo/smoothui/components/flex-reel";
import { GALLERY_ART as art } from "./shared/gallery-art";

export const fullCanvas = true;

const photos = [
  art.dawn,
  art.autumnPath,
  art.redEscarpment,
  art.coastalCurve,
  art.roseIce,
];
export default function FlexReelDemo() {
  return (
    <div className="grid min-h-[var(--demo-stage-height,16rem)] w-full place-items-center">
      <FlexReel
        className="max-w-none"
        data-sui-sound-gesture="slide"
        images={photos}
      />
    </div>
  );
}
