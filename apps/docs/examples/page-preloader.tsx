"use client";

import PagePreloader, {
  PAGE_PRELOADER_VARIANTS,
  type PagePreloaderVariant,
} from "@repo/smoothui/components/page-preloader";
import Image from "next/image";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const VARIANT_LABELS: Record<PagePreloaderVariant, string> = {
  curtain: "Curtain",
  pixel: "Pixel",
  stairs: "Stairs",
  words: "Words",
};
const OPTIONS = PAGE_PRELOADER_VARIANTS.map((value) => ({
  label: VARIANT_LABELS[value],
  value,
}));
const WORDS = ["Fieldwork", "Journal"];

export const fullCanvas = true;

export default function PagePreloaderDemo() {
  const [variant, setVariant] = useState<PagePreloaderVariant>("words");
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const replay = () => {
    setPlaying(true);
    setRun((id) => id + 1);
  };

  return (
    <div className="relative w-full">
      <div className="relative isolate mx-auto h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 w-full in-[#poster-root]:max-w-xl overflow-hidden bg-muted">
        <Image
          {...GALLERY_ART.mirroredPeak}
          className="object-cover"
          fill
          loading="eager"
          sizes="100vw"
          unoptimized
        />
        <PagePreloader
          background="bg-card"
          container
          duration={680}
          key={run}
          onComplete={() => setPlaying(false)}
          variant={variant}
          words={WORDS}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Style"
          onValueChange={(selectedValue) => {
            const next = PAGE_PRELOADER_VARIANTS.find(
              (item) => item === selectedValue,
            );
            if (next) {
              setVariant(next);
              replay();
            }
          }}
          options={OPTIONS}
          value={variant}
        />
        <DemoOptionButton disabled={playing} onClick={replay}>
          Replay
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
