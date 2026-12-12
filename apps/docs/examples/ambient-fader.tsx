"use client";
import AmbientFader from "@repo/smoothui/components/ambient-fader";
import { GALLERY_ART } from "./shared/gallery-art";
export default function AmbientFaderDemo() {
  return (
    <AmbientFader {...GALLERY_ART.supper} label="Courtyard · Pendant lights" />
  );
}
