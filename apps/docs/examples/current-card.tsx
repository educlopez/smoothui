import CurrentCard from "@repo/smoothui/components/current-card";

export const fullCanvas = true;

export default function CurrentCardDemo() {
  return (
    <div className="grid min-h-[var(--demo-stage-height,20rem)] w-full place-items-center px-5 py-5">
      <div className="w-full max-w-[min(26rem,62dvh)]">
        <CurrentCard
          className="rounded-2xl"
          first={{
            alt: "Pastoral Landscape: The Roman Campagna, Claude Lorrain",
            src: "/examples/gallery-art/current-campagna.webp",
          }}
          second={{
            alt: "The Oxbow, Thomas Cole",
            src: "/examples/gallery-art/current-oxbow.webp",
          }}
        />
      </div>
    </div>
  );
}
