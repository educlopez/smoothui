"use client";
import AsciiRender from "@repo/smoothui/components/ascii-render";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

import { GALLERY_ART } from "./shared/gallery-art";
export const fullCanvas = true;
export default function AsciiRenderDemo() {
  const [ascii, setAscii] = useState(true);
  const [columns, setColumns] = useState(104);
  const [color, setColor] = useState(false);
  return (
    <div className="relative w-full">
      <div className="relative in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl">
        <AsciiRender
          className="size-full"
          phosphor
          source={{ src: GALLERY_ART.winterCascade.src, type: "image" }}
          alt={GALLERY_ART.winterCascade.alt}
          charset="@MH8#*+=-:. "
          invert
          columns={columns}
          revealed={ascii}
          color={color ? "source" : "mono"}
        />
        <button
          className="focus-ring absolute inset-0 grid place-items-center outline-none focus-visible:ring-inset"
          aria-pressed={ascii}
          aria-label="ASCII"
          type="button"
          onClick={() => setAscii(!ascii)}
        >
          <span
            aria-hidden="true"
            className="absolute bottom-6 rounded-full bg-card px-5 py-3 font-medium text-foreground text-sm shadow-sm"
          >
            {ascii ? "Original" : "ASCII"}
          </span>
        </button>
      </div>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Columns"
          min={32}
          max={128}
          value={columns}
          onChange={(event) => setColumns(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => setColor(!color)}>
          {color ? "Monochrome" : "Source colors"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
