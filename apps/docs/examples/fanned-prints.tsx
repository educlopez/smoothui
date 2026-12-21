"use client";
import FannedPrints from "@repo/smoothui/components/fanned-prints";
import { SATURATED_ACRYLIC as art } from "./shared/demo-art";

const photos = [art[2], art[1], art[0], art[5], art[3]];
export default function FannedPrintsDemo() {
  return (
    <FannedPrints
      aria-label="Abstract acrylic prints"
      className="mx-auto"
      images={photos}
      role="group"
    />
  );
}
