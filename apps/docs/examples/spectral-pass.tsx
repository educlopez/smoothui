import SpectralPass from "@repo/smoothui/components/spectral-pass";

const members = [
  {
    id: "nia",
    name: "Nia Duarte",
    number: "FIELD / M–02041",
    portrait: "/examples/portraits/studio-side.webp",
    title: "Field photographer",
  },
  {
    id: "teo",
    name: "Teo Chen",
    number: "FIELD / M–02042",
    portrait: "/examples/portraits/studio-front.webp",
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
