"use client";
import SpinBloom from "@repo/smoothui/components/spin-bloom";
export default function SpinBloomDemo() {
  return (
    <div className="relative aspect-[1.3] w-full max-w-md overflow-clip rounded-2xl bg-smooth-1000 dark:bg-smooth-50">
      <SpinBloom
        className="absolute -right-[27%] -bottom-[55%] w-full"
        petals={12}
      />
    </div>
  );
}
