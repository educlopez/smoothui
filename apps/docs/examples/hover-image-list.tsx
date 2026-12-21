"use client";

import HoverImageList from "@repo/smoothui/components/hover-image-list";

import { castPeople } from "@smoothui/data/cast";

const items = castPeople.slice(0, 4).map((image) => ({
  alt: image.alt,
  id: image.id,
  image: `${image.src}?tr=w-640,h-480,f-auto`,
  meta: image.role,
  title: image.name,
}));

export const fullCanvas = true;

export default function HoverImageListDemo() {
  return (
    <HoverImageList
      className="in-[#poster-root]:mx-auto h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 in-[#poster-root]:max-w-xl"
      imageSize={220}
      items={items}
    />
  );
}
