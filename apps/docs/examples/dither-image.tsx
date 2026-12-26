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
import { BLUE_BRUSHWORK as art } from "./shared/demo-art";

const methods = [
  "screen",
  "bayer",
  "atkinson",
  "floyd-steinberg",
  "threshold",
] as const;
const photos = {
  "Blue and white": art[2],
  "Bright blue": art[1],
  "Deep blue": art[0],
  "Layered blue": art[3],
};
const photoNames = Object.keys(photos);
export const fullCanvas = true;
export default function DitherImageDemo() {
  const [photo, setPhoto] = useState<keyof typeof photos>("Deep blue");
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
        className="group/dither relative in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl overflow-hidden"
        ref={stage}
      >
        <DitherImage
          {...photos[photo]}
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
          className="pointer-events-none absolute top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card text-foreground shadow-sm group-has-focus-visible/dither:ring-[3px] group-has-focus-visible/dither:ring-ring/80"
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
          label="Artwork"
          value={photo}
          options={photoNames.map((value) => ({ label: value, value }))}
          onValueChange={(selectedValue) => {
            if (Object.hasOwn(photos, selectedValue)) {
              setPhoto(selectedValue as keyof typeof photos);
            }
          }}
        />
        <DemoOptionSelect
          label="Algorithm"
          value={algorithm}
          options={methods.map((value) => ({ label: value, value }))}
          onValueChange={(selectedValue) =>
            setAlgorithm(
              methods.find((method) => method === selectedValue) ?? "atkinson",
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
