"use client";

import WaveText from "@repo/smoothui/components/wave-text";

export default function WaveTextDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center text-center">
      <WaveText
        amplitude={7}
        className="font-allo-display font-semibold text-4xl text-foreground leading-tight tracking-tight sm:text-6xl"
        duration={1.05}
      >
        Good things take time.
      </WaveText>
    </div>
  );
}
