"use client";
import EchoBasin from "@repo/smoothui/components/echo-basin";
import Image from "next/image";
import { GALLERY_ART as art } from "./shared/gallery-art";
export const fullCanvas = true;
export default function EchoBasinDemo() {
  return (
    <EchoBasin className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl cursor-pointer">
      <Image
        src={art.turquoiseFalls.src}
        alt={art.turquoiseFalls.alt}
        width={1200}
        height={800}
        unoptimized
        draggable={false}
        className="size-full select-none object-cover"
      />
    </EchoBasin>
  );
}
