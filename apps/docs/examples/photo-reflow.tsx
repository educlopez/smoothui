import PhotoReflow from "@repo/smoothui/components/photo-reflow";
import Image from "next/image";

const scenes = [
  ["terracotta-dunes", "Terracotta dunes"],
  ["turquoise-canyon", "Turquoise canyon"],
  ["alpine-dawn", "Alpine dawn"],
];
const photos = scenes.map(([id, label]) => ({
  id,
  image: (
    <Image
      alt={label}
      fill
      sizes="(max-width: 640px) 90vw, 600px"
      src={`/examples/gallery-art/${id}.webp`}
      unoptimized
    />
  ),
  label,
}));
export default function PhotoReflowDemo() {
  return <PhotoReflow photos={photos} />;
}
