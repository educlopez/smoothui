"use client";

import SvgClipMask from "@repo/smoothui/components/svg-clip-mask";
import Image from "next/image";
import { GALLERY_ART } from "./shared/gallery-art";

const MORPH_PATHS = [
  "M0.5,0.02 C0.75,0.02 0.98,0.25 0.98,0.5 C0.98,0.75 0.75,0.98 0.5,0.98 C0.25,0.98 0.02,0.75 0.02,0.5 C0.02,0.25 0.25,0.02 0.5,0.02 Z",
  "M0.5,0.1 C0.85,0.05 0.95,0.35 0.9,0.55 C0.95,0.85 0.65,0.95 0.5,0.9 C0.15,0.98 0.05,0.65 0.1,0.45 C0.05,0.15 0.35,0.05 0.5,0.1 Z",
];

export default function SvgClipMaskDemo() {
  return (
    <div className="grid min-h-72 w-full place-items-center">
      <SvgClipMask animate="morph" morphPaths={MORPH_PATHS} shape="blob">
        <Image
          {...GALLERY_ART.sandstoneWindow}
          className="size-56 object-cover sm:size-64"
          height={560}
          unoptimized
          width={900}
        />
      </SvgClipMask>
    </div>
  );
}
