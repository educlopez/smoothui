"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useRef } from "react";
import {
  type ScanPhase,
  type Sector,
  sectorSize,
  sectorTokens,
} from "./sector-field";

interface Band {
  from: number;
  item: Sector;
  to: number;
}

const W = 440;
const H = 46;
const MID = 23;

function bandPath(from: number, to: number, wave: number, strength: number) {
  const shape = (x: number) => {
    const d = (x - wave) / 42;
    const wavelet = Math.exp(-d * d * 0.53);
    const reach = 14 + strength * 9.5 * wavelet;
    return {
      bottom: MID + reach * 0.64,
      top: MID - reach + strength * Math.sin(d * 2.4) * wavelet * 4,
    };
  };
  const n = Math.max(1, Math.ceil((to - from) / 6));
  const top: string[] = [];
  const bottom: string[] = [];
  for (let index = 0; index <= n; index += 1) {
    const x = from + ((to - from) * index) / n;
    const y = shape(x);
    top.push(`${x.toFixed(2)},${y.top.toFixed(2)}`);
    bottom.unshift(`${x.toFixed(2)},${y.bottom.toFixed(2)}`);
  }
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
}

function LiquidBand({
  band,
  wave,
  strength,
  dim,
}: {
  band: Band;
  wave: MotionValue<number>;
  strength: MotionValue<number>;
  dim: boolean;
}) {
  const d = useTransform(() =>
    bandPath(band.from, band.to, wave.get(), strength.get()),
  );
  return (
    <motion.path
      animate={{ opacity: dim ? 0.46 : 1 }}
      d={d}
      data-liquid-band={band.item.id}
      fill={`var(${sectorTokens[band.item.tone]})`}
      initial={false}
      transition={{ duration: 0.18 }}
    />
  );
}

export default function LiquidMeter({
  items,
  capacity,
  phase,
  progress,
  focus,
  reduced: parentReduced,
}: {
  items: readonly Sector[];
  capacity: number;
  phase: ScanPhase;
  progress: number;
  focus?: string;
  reduced: boolean | null;
}) {
  const systemReduced = useReducedMotion();
  const reduced = parentReduced || systemReduced;
  const wave = useMotionValue(0);
  const strength = useMotionValue(0);
  const animation = useRef<ReturnType<typeof animate>[]>([]);
  const total = items.reduce((sum, item) => sum + sectorSize(item.size), 0);
  const scale = W / Math.max(1, capacity, total);
  let length = 0;
  let painted = 0;
  const bands = items.map((item) => {
    const full = sectorSize(item.size);
    let shown = full;
    if (phase === "scanning") {
      shown = Math.max(0, Math.min(full, total * progress - length));
    } else if (phase === "clearing" && item.clearable) {
      shown = full * (1 - progress);
    }
    const from = painted * scale;
    length += full;
    painted += shown;
    return { from, item, to: painted * scale };
  });
  const marked = bands.find((band) => band.item.id === focus);
  const mid = marked ? (marked.from + marked.to) / 2 : 0;
  useEffect(() => {
    for (const running of animation.current) {
      running.stop();
    }
    if (reduced) {
      wave.set(mid);
      strength.set(0);
      return;
    }
    const spring = {
      damping: 22,
      mass: 0.75,
      stiffness: 190,
      type: "spring",
    } as const;
    if (strength.get() < 0.05) {
      wave.set(mid);
    }
    animation.current = [
      animate(wave, mid, spring),
      animate(strength, focus ? 1 : 0, spring),
    ];
    return () => {
      for (const running of animation.current) {
        running.stop();
      }
    };
  }, [focus, mid, reduced, strength, wave]);
  return (
    <div className="relative grid h-full items-center">
      <svg
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 size-full overflow-visible",
          focus && "drop-shadow-sm",
        )}
        data-liquid-meter=""
        preserveAspectRatio="none"
        viewBox={`0 0 ${W} ${H}`}
      >
        <rect
          className="fill-current opacity-10"
          height="23"
          rx="8"
          width={W}
          y="9"
        />
        {bands
          .filter((band) => band.to > band.from)
          .map((band) => (
            <LiquidBand
              band={band}
              dim={Boolean(focus && band.item.id !== focus)}
              key={band.item.id}
              strength={strength}
              wave={wave}
            />
          ))}
      </svg>
    </div>
  );
}
