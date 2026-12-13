"use client";
import AmbientFader from "@repo/smoothui/components/ambient-fader";
import { GALLERY_ART } from "./shared/gallery-art";
export default function AmbientFaderDemo() {
  return (
    <AmbientFader
      {...GALLERY_ART.cinema}
      defaultValue={72}
      label="Garden lights"
    />
  );
}
