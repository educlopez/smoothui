"use client";
import RimePane from "@repo/smoothui/components/rime-pane";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function RimePaneDemo() {
  return (
    <RimePane className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl">
      <Image
        src={art.cloudForest.src}
        alt={art.cloudForest.alt}
        width={1200}
        height={800}
        unoptimized
        draggable={false}
        className="size-full select-none object-cover"
      />
    </RimePane>
  );
}
