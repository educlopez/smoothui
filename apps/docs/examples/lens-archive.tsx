import LensArchive from "@repo/smoothui/components/lens-archive";
import { GALLERY_ART as a } from "./shared/gallery-art";

export const fullCanvas = true;
const pictures = [
  a.cinema,
  a.wind,
  a.canyon,
  a.alpine,
  a.terraces,
  a.cove,
  a.glacier,
  a.forest,
  a.river,
].map(({ alt, src }) => ({ id: src, src, title: alt }));
export default function LensArchiveDemo() {
  return <LensArchive items={pictures} />;
}
