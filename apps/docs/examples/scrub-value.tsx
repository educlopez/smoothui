import ScrubValue from "@repo/smoothui/components/scrub-value";

export const fullCanvas = true;

export default function ScrubValueDemo() {
  return (
    <div className="grid min-h-[var(--demo-stage-height,14rem)] w-full place-items-center px-4">
      <ScrubValue
        defaultValue={31}
        label="Radius"
        min={0}
        step={0.1}
        unit="px"
      />
    </div>
  );
}
