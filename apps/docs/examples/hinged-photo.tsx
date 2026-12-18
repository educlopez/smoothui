import HingedPhoto from "@repo/smoothui/components/hinged-photo";
import Image from "next/image";

const photo = (slug: string, label: string) => ({
  image: (
    <Image
      alt={label}
      fill
      sizes="(max-width: 640px) 90vw, 600px"
      src={`/examples/gallery-art/${slug}.webp`}
      unoptimized
    />
  ),
  label,
});
const cover = photo("mirrored-peak", "Mirrored peak");
const photos = [
  photo("turquoise-falls", "Turquoise falls"),
  photo("coastal-curve", "Coastal curve"),
  photo("sandstone-window", "Sandstone window"),
];
export default function HingedPhotoDemo() {
  return <HingedPhoto cover={cover} photos={photos} />;
}
