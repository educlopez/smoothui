"use client";
import MailPocket from "@repo/smoothui/components/mail-pocket";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function MailPocketDemo() {
  return (
    <MailPocket
      aria-label="Open letter"
      defaultPressed
      src={art.mirroredPeak.src}
    />
  );
}
