import type { DocsSoundCollection } from "@docs/lib/foley-sounds";
import Image from "next/image";

export const albumDirectory = "/sounds/editions";

export function Cover({ bank }: { bank: DocsSoundCollection }) {
  return (
    <Image
      alt=""
      className="object-cover"
      fill
      sizes="(max-width: 768px) 148px, 240px"
      src={`${albumDirectory}/${bank}.webp`}
    />
  );
}
