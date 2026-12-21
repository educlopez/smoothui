import PrintDrum from "@repo/smoothui/components/print-drum";
import { SATURATED_ACRYLIC as art } from "./shared/demo-art";

const photos = [
  art[0],
  art[6],
  art[4],
  art[3],
  art[8],
  art[2],
  art[1],
  art[7],
  art[9],
  art[5],
].map(({ alt, src }) => ({ alt, id: src, src }));
export default function PrintDrumDemo() {
  return <PrintDrum items={photos} />;
}
