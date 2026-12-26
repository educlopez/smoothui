"use client";

import InteractiveImageSelector, {
  type ImageData,
} from "@repo/smoothui/components/interactive-image-selector";
import { getAvatarUrl } from "@smoothui/data";
import { castPeople } from "@smoothui/data/cast";

const photos: ImageData[] = castPeople.slice(0, 6).map((portrait, index) => ({
  alt: portrait.alt,
  id: index + 1,
  src: getAvatarUrl(portrait.src),
}));

export default function InteractiveImageSelectorDemo() {
  return <InteractiveImageSelector className="max-w-sm" images={photos} />;
}
