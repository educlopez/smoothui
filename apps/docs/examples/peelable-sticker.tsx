"use client";
import PeelableSticker from "@repo/smoothui/components/peelable-sticker";
import Image from "next/image";
import { useState } from "react";
import { ExperimentCanvas } from "./experiment-canvas";
import { ExperimentControls } from "./experiment-controls";
import { DEMO_CAST } from "./shared/demo-cast";

export const fullCanvas = true;

export default function PeelableStickerDemo() {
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
        <PeelableSticker
          back={
            <div className="grid size-full place-items-center bg-card p-3 font-medium text-sm">
              {DEMO_CAST.maple.name}
            </div>
          }
          backClassName="size-full rounded-sm"
          boundsRef={boundsRef}
          key={reset}
          label="Turn the photo over"
          sound={sound}
          tearable
        >
          <div className="relative h-36 w-36 rounded-sm bg-card p-1.5 pb-5 shadow-sm">
            <Image
              alt={DEMO_CAST.maple.alt}
              className="size-full select-none object-cover"
              draggable={false}
              height={144}
              src={DEMO_CAST.maple.src}
              width={144}
            />
          </div>
        </PeelableSticker>
      )}
    </ExperimentCanvas>
  );
}
