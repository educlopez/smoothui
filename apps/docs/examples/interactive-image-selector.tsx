"use client";

import InteractiveImageSelector, {
  type ImageData,
} from "@repo/smoothui/components/interactive-image-selector";
import { castPeople } from "@smoothui/data/cast";

const photos: ImageData[] = castPeople.slice(0, 6).map((portrait, index) => ({
  alt: portrait.alt,
  id: index + 1,
  src: `${portrait.src}?tr=w-400,h-400,q-80,f-auto`,
}));

export default function InteractiveImageSelectorDemo() {
  return <InteractiveImageSelector className="max-w-sm" images={photos} />;
}
