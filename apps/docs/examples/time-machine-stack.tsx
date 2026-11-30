"use client";

import TimeMachineStack from "@repo/smoothui/components/time-machine-stack";
import Image from "next/image";
import { useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

const items = [
  GALLERY_ART.coast,
  GALLERY_ART.glacier,
  GALLERY_ART.alpine,
  GALLERY_ART.terraces,
].map((image) => ({
  content: (
    <Image
      {...image}
      className="h-full w-full select-none object-cover"
      draggable={false}
      height={560}
      width={900}
      unoptimized
    />
  ),
  id: image.src,
}));

export default function TimeMachineStackDemo() {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex h-80 w-full max-w-lg flex-col justify-center">
      <TimeMachineStack
        className="min-h-0 flex-1"
        index={index}
        items={items}
        onIndexChange={setIndex}
      />
    </div>
  );
}
