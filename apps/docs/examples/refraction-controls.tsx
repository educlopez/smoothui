import RefractionControls from "@repo/smoothui/components/refraction-controls";

export const fullCanvas = true;

export default function RefractionControlsDemo() {
  return (
    <RefractionControls
      background="/examples/gallery-art/refraction-silver.svg"
      className="aspect-auto h-[var(--demo-stage-height,20rem)] rounded-none border-none"
      sliderLabel="Glass slider"
      switchLabel="Glass switch"
    />
  );
}
