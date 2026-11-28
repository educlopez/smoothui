"use client";
import BreakableVinyl from "@repo/smoothui/components/breakable-vinyl";
import { useState } from "react";
import { ExperimentCanvas } from "./experiment-canvas";
import { ExperimentControls } from "./experiment-controls";

export const fullCanvas = true;

export default function BreakableVinylDemo() {
  const [sound, setSound] = useState(false);
  const [reset, setReset] = useState(0);
  return (
    <ExperimentCanvas
      controls={
        <ExperimentControls
          onReset={() => setReset((current) => current + 1)}
          onSoundChange={setSound}
          sound={sound}
        />
      }
    >
      {(boundsRef) => (
        <BreakableVinyl
          alt="Hybrid Theory sleeve"
          className="w-28 sm:w-36"
          cover="/examples/dynamic-island/hybrid-theory.webp"
          boundsRef={boundsRef}
          key={reset}
          sound={sound}
          turn={-8}
        />
      )}
    </ExperimentCanvas>
  );
}
