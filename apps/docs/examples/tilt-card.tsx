"use client";

import TiltCard from "@repo/smoothui/components/tilt-card";
import Image from "next/image";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const surfaces = [
  { label: "Glazed", value: "glazed" },
  { label: "Matte", value: "matte" },
];

export default function TiltCardDemo() {
  const [surface, setSurface] = useState("glazed");

  return (
    <div className="grid min-h-84 w-full place-items-center px-6 py-10">
      <TiltCard
        className="aspect-[1.4] w-full max-w-86 rounded-2xl bg-card shadow-lg"
        glare={surface === "glazed"}
        glareOpacity={0.28}
        maxTilt={13}
        parallax
        perspective={860}
        scale={1.025}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
          <Image
            alt={GALLERY_ART.alpine.alt}
            className="size-full scale-110 object-cover"
            data-tilt-depth="0.22"
            draggable={false}
            height={560}
            loading="eager"
            sizes="(max-width: 425px) 85vw, 344px"
            src={GALLERY_ART.alpine.src}
            width={900}
          />
        </div>
        <div
          className="overlay-surface absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-lg bg-popover/90 px-3 py-2 text-popover-foreground backdrop-blur-md"
          data-tilt-depth="0.65"
        >
          <p className="font-medium text-sm">Alpine passage</p>
          <p className="text-muted-foreground text-xs tabular-nums">2,480 m</p>
        </div>
      </TiltCard>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Finish"
          onValueChange={(selectedValue) => setSurface(selectedValue)}
          options={surfaces}
          value={surface}
        />
      </DemoOptionsPanel>
    </div>
  );
}
