import PrintDrum from "@repo/smoothui/components/print-drum";
import { GALLERY_ART as a } from "./shared/gallery-art";

const photos = [
  a.alpine,
  a.canyon,
  a.cinema,
  a.coast,
  a.forest,
  a.wind,
  a.terracotta,
  a.terraces,
  a.dawn,
  a.glacier,
].map(({ alt, src }) => ({ alt, id: src, src }));
export default function PrintDrumDemo() {
  return <PrintDrum items={photos} />;
}
