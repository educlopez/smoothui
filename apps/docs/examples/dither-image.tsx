"use client";
import DitherImage, {
  type DitherAlgorithm,
} from "@repo/smoothui/components/dither-image";
import { ChevronsLeftRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const methods = [
  "screen",
  "bayer",
  "atkinson",
  "floyd-steinberg",
  "threshold",
] as const;
const photos = ["river", "forest", "glacier", "terracotta"] as const;
export const fullCanvas = true;
export default function DitherImageDemo() {
  const [photo, setPhoto] = useState<(typeof photos)[number]>("river");
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ height: 450, width: 720 });
  useEffect(() => {
    const node = stage.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width && contentRect.height) {
        setSize({
          height: Math.round(contentRect.height),
          width: Math.round(contentRect.width),
        });
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [split, setSplit] = useState(68);
  const [pixel, setPixel] = useState(3);
  const [algorithm, setAlgorithm] = useState<DitherAlgorithm>("screen");
  return (
    <div className="relative w-full">
      <div
        className="relative in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl overflow-hidden has-focus-visible:ring-2 has-focus-visible:ring-ring"
        ref={stage}
      >
        <DitherImage
          {...GALLERY_ART[photo]}
          sourceColor
          className="size-full! rounded-none"
          width={size.width}
          height={size.height}
          algorithm={algorithm}
          pixelSize={pixel}
          coverage={split}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-card"
          style={{ left: `${split}%` }}
        />
        <span
          aria-hidden="true"
          style={{ left: `clamp(22px, ${split}%, 100% - 22px)` }}
          className="pointer-events-none absolute top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card text-foreground shadow-sm"
        >
          <ChevronsLeftRight size={17} />
        </span>
        <input
          aria-label="Dither coverage"
          aria-valuetext={`${split}% dithered`}
          className="absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0 [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none"
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(event) => setSplit(event.currentTarget.valueAsNumber)}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Photo"
          value={photo}
          options={photos.map((value) => ({ label: value, value }))}
          onValueChange={(selectedValue) =>
            setPhoto(photos.find((v) => v === selectedValue) ?? "river")
          }
        />
        <DemoOptionSelect
          label="Algorithm"
          value={algorithm}
          options={methods.map((value) => ({ label: value, value }))}
          onValueChange={(selectedValue) =>
            setAlgorithm(
              methods.find((method) => method === selectedValue) ?? "atkinson"
            )
          }
        />
        <DemoOptionRange
          label="Pixel size"
          min={1}
          max={8}
          value={pixel}
          onChange={(event) => setPixel(event.currentTarget.valueAsNumber)}
        />
      </DemoOptionsPanel>
    </div>
  );
}
