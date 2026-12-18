import SpectralPass from "@repo/smoothui/components/spectral-pass";
import { DEMO_CAST } from "./shared/demo-cast";

const members = [
  {
    id: DEMO_CAST.zara.id,
    name: DEMO_CAST.zara.name,
    number: "FIELD / M–02041",
    portrait: DEMO_CAST.zara.src,
    title: "Field photographer",
  },
  {
    id: DEMO_CAST.jun.id,
    name: DEMO_CAST.jun.name,
    number: "FIELD / M–02042",
    portrait: DEMO_CAST.jun.src,
    title: "Archive editor",
  },
];

export default function SpectralPassDemo() {
  return (
    <div className="dark grid min-h-[min(22rem,100dvh)] w-full place-items-center bg-smooth-100 px-5 py-5">
      <SpectralPass collection="Fieldwork Society" members={members} />
    </div>
  );
}
