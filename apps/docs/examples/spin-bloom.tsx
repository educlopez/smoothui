"use client";
import SpinBloom from "@repo/smoothui/components/spin-bloom";

export const fullCanvas = true;

export default function SpinBloomDemo() {
  return (
    <div className="relative h-[var(--demo-stage-height,17rem)] w-full overflow-clip">
      <SpinBloom
        className="absolute -right-[12%] -bottom-1/3 w-[min(90%,40rem)]"
        petals={12}
      />
    </div>
  );
}
