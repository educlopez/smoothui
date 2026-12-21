"use client";
import PrismBeam from "@repo/smoothui/components/prism-beam";
import { Copy, Shuffle } from "lucide-react";
import { useRef, useState } from "react";

const palettes = [
  ["info", "brand", "warning"],
  ["success", "info", "blue"],
  ["warning", "brand", "brand-secondary"],
  ["blue", "info", "brand"],
];
export default function GradientPicker() {
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("Copy CSS");
  const stops = palettes[index].map((name) => `var(--color-${name})`);
  const surface = useRef<HTMLDivElement>(null);
  const background = [
    "linear-gradient(color-mix(in srgb, var(--color-on-brand) 10%, transparent), color-mix(in srgb, var(--color-on-brand) 52%, transparent), transparent)",
    `radial-gradient(ellipse 75% 100% at 20% 110%, ${stops[2]}, transparent 96%)`,
    `radial-gradient(ellipse 90% 110% at 92% 105%, ${stops[1]} 10%, transparent 95%)`,
    `linear-gradient(145deg, ${stops[0]} 20%, ${stops[1]} 84%)`,
  ].join(", ");
  async function copy() {
    try {
      if (!surface.current) {
        return;
      }
      const css = getComputedStyle(surface.current).backgroundImage;
      await navigator.clipboard.writeText(`background: ${css};`);
      setMessage("Copied");
    } catch {
      setMessage("Copy failed");
    }
  }
  return (
    <div
      className="relative grid size-full place-items-center overflow-hidden"
      ref={surface}
      style={{ background }}
    >
      <PrismBeam
        glow
        spectrum={stops.join(", ")}
        className="rounded-full bg-card p-0.5 shadow-xl"
      >
        <div className="relative flex items-center rounded-full bg-card p-1 text-sm">
          <button
            type="button"
            className="focus-ring state-transition flex h-11 items-center gap-2 rounded-full px-4 font-medium outline-none hover:bg-muted"
            onClick={() => {
              setIndex((index + 1) % palettes.length);
              setMessage("Copy CSS");
            }}
          >
            <Shuffle size={16} aria-hidden="true" />
            Shuffle
          </button>
          <span className="h-5 w-px bg-border" />
          <button
            type="button"
            className="focus-ring state-transition flex h-11 min-w-28 items-center justify-center gap-2 rounded-full px-3 font-medium outline-none hover:bg-muted"
            onClick={copy}
            aria-label="Copy CSS"
          >
            <Copy size={16} aria-hidden="true" />
            <span role="status">{message}</span>
          </button>
        </div>
      </PrismBeam>
    </div>
  );
}
