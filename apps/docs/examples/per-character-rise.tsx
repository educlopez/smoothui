"use client";

import PerCharacterRise from "@repo/smoothui/components/per-character-rise";

export default function PerCharacterRiseDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center px-4 text-center">
      <PerCharacterRise className="font-allo-display font-semibold text-5xl tracking-tight">
        Type in flight.
      </PerCharacterRise>
    </div>
  );
}
