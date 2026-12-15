"use client";

import CursorFollow from "@repo/smoothui/components/cursor-follow";
import Image from "next/image";
import { GALLERY_ART } from "./shared/gallery-art";

const places = [
  { image: GALLERY_ART.coast, name: "Volcanic Coast" },
  { image: GALLERY_ART.glacier, name: "Glacial Lagoon" },
];

export const fullCanvas = true;

export default function CursorFollowDemo() {
  return (
    <CursorFollow className="grid h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 place-items-center">
      <div className="grid w-full max-w-md grid-cols-2 gap-3 p-4">
        {places.map(({ image, name }) => (
          <figure data-cursor-text={name} key={name}>
            <Image
              alt={image.alt}
              className="aspect-[4/5] w-full rounded-2xl object-cover"
              height={270}
              loading="eager"
              src={image.src}
              width={216}
            />
            <figcaption className="mt-2 text-muted-foreground text-xs">
              {name}
            </figcaption>
          </figure>
        ))}
      </div>
    </CursorFollow>
  );
}
