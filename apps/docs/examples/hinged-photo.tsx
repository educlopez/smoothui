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
const cover = photo("alpine-dawn", "Alpine dawn");
const photos = [
  photo("turquoise-canyon", "Turquoise canyon"),
  photo("volcanic-coast", "Volcanic coast"),
  photo("terracotta-dunes", "Terracotta dunes"),
];
export default function HingedPhotoDemo() {
  return <HingedPhoto cover={cover} photos={photos} />;
}
