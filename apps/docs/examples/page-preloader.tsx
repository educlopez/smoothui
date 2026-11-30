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

export default function PagePreloaderDemo() {
  const [variant, setVariant] = useState<PagePreloaderVariant>("curtain");
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const replay = () => {
    setPlaying(true);
    setRun((id) => id + 1);
  };

  return (
    <div className="w-full max-w-lg">
      <div className="relative isolate aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
        <Image
          {...GALLERY_ART.cove}
          className="object-cover"
          fill
          loading="eager"
          sizes="(min-width: 640px) 512px, 100vw"
          unoptimized
        />
        <PagePreloader
          container
          duration={1400}
          key={run}
          onComplete={() => setPlaying(false)}
          variant={variant}
          words={WORDS}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Style"
          onChange={(event) => {
            const next = PAGE_PRELOADER_VARIANTS.find(
              (item) => item === event.currentTarget.value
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
