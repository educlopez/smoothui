"use client";

import PhotoStack, {
  type PhotoStackPhoto,
} from "@repo/smoothui/components/photo-stack";
import { GALLERY_ART } from "./shared/gallery-art";

const photos: PhotoStackPhoto[] = [
  { ...GALLERY_ART.cove, id: "cove", name: "Tidal cove", role: "01 / 04" },
  {
    ...GALLERY_ART.terraces,
    id: "terraces",
    name: "Rice terraces",
    role: "02 / 04",
  },
  {
    ...GALLERY_ART.coast,
    id: "coast",
    name: "Black-sand coast",
    role: "03 / 04",
  },
  {
    ...GALLERY_ART.forest,
    id: "forest",
    name: "Evergreen forest",
    role: "04 / 04",
  },
];

export default function PhotoStackDemo() {
  return (
    <div className="grid min-h-88 w-full place-items-center px-6 py-6">
      <PhotoStack photos={photos} />
    </div>
  );
}
