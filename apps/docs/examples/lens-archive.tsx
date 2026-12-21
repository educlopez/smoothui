import LensArchive from "@repo/smoothui/components/lens-archive";
import { GALLERY_ART as a } from "./shared/gallery-art";

export const fullCanvas = true;
const pictures = [
  a.cinema,
  a.summit,
  a.roseSlot,
  a.mirroredPeak,
  a.terraces,
  a.coastalCurve,
  a.glacier,
  a.cloudForest,
  a.roseSlot,
].map(({ alt, src }) => ({ id: src, src, title: alt }));
export default function LensArchiveDemo() {
  return <LensArchive items={pictures} />;
}
