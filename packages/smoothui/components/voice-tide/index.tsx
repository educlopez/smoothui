"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

export type VoiceTideProps = ComponentPropsWithRef<"div"> & {
  /** Normalised live input amplitude. */
  level?: number;
  /** A recording overrides live input. */
  peaks?: readonly number[];
  progress?: number;
  paused?: boolean;
  state?: "listening" | "thinking" | "idle";
};
type Mode = NonNullable<VoiceTideProps["state"]>;
const bars = Array.from({ length: 31 }, (_, i) => i);
const strands = Array.from({ length: 23 }, (_, i) => (i - 11) / 11);
const unit = (value: number) =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

// Each strand is a cross section through the same travelling pressure wave.
// The envelope pins both endpoints, even when the gain changes abruptly.
function curve(phase: number, level: number, mode: Mode, strand: number) {
  const points: string[] = [];
  for (let i = 0; i <= 75; i++) {
    const u = i / 75;
    const x = u - 0.5;
    const envelope = Math.sin(Math.PI * u) ** 2;
    const a = phase + strand * 1.35;
    const band =
      0.64 * Math.sin(16 * x - a) +
      0.24 * Math.cos(29 * x + a * 0.72) +
      0.12 * Math.sin(41 * x - a * 0.45);
    let height = level * envelope * band;
    if (mode === "thinking") {
      const offset = x - 0.32 * Math.sin(phase * 0.68 + strand * 0.75);
      height =
        Math.exp(-98 * offset * offset) *
        Math.sin(23 * offset + strand * 2.7) *
        0.53 *
        envelope;
    }
    if (mode === "idle") {
      height = 0.028 * envelope * Math.sin(10 * x + strand * 2);
    }
    points.push(`${i * 8},${(120 - height * 111).toFixed(2)}`);
  }
  return points.join(" ");
}

function Signal({
  level,
  mode,
  paused,
}: {
  level: number;
  mode: Mode;
  paused: boolean;
}) {
  const reduced = useReducedMotion();
  const id = useId();
  const group = useRef<SVGGElement>(null);
  const target = useRef(level);
  const clock = useRef({ level, phase: 1.6 });
  // Seed the server frame; live samples are drawn directly by the clock.
  const [initialLines] = useState(() =>
    strands.map((k) => curve(1.6, level, mode, k))
  );
  const repaint = useRef<(() => void) | null>(null);
  useEffect(() => {
    target.current = level;
    if (reduced && !paused) {
      clock.current.level = level;
      repaint.current?.();
    }
  }, [level, reduced, paused]);
  useEffect(() => {
    const node = group.current;
    if (!node) {
      return;
    }
    const lines = Array.from(node.querySelectorAll("polyline"));
    const clockState = clock.current;
    const draw = () => {
      for (const [index, line] of lines.entries()) {
        line.setAttribute(
          "points",
          curve(clockState.phase, clockState.level, mode, strands[index])
        );
      }
    };
    if (reduced) {
      clockState.level = target.current;
    }
    draw();
    repaint.current = draw;
    if (paused || reduced || mode === "idle") {
      return () => {
        repaint.current = null;
      };
    }
    let frame = 0,
      last = 0;
    const tick = (now: number) => {
      if (!last || now - last >= 1000 / 36) {
        const dt = last ? Math.min(0.06, (now - last) / 1000) : 0;
        last = now;
        clockState.phase +=
          dt * (mode === "thinking" ? 2.9 : 3.1 + clockState.level * 1.9);
        const rate = target.current > clockState.level ? 25 : 9;
        clockState.level +=
          (target.current - clockState.level) * (1 - Math.exp(-dt * rate));
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) {
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(node);
    return () => {
      repaint.current = null;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [mode, paused, reduced]);

  return (
    <svg
      viewBox="0 0 600 240"
      preserveAspectRatio="none"
      className="size-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="600"
          y1="0%"
          y2="0%"
        >
          <stop offset="0" stopColor="var(--color-blue)" stopOpacity="0" />
          <stop offset=".19" stopColor="var(--color-blue)" />
          <stop offset=".38" stopColor="var(--color-green)" />
          <stop offset=".53" stopColor="var(--color-on-brand)" />
          <stop offset=".68" stopColor="var(--color-brand)" />
          <stop offset=".84" stopColor="var(--color-amber)" />
          <stop offset="1" stopColor="var(--color-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g ref={group} fill="none" stroke={`url(#${id})`} strokeLinecap="round">
        {strands.map((k, index) => (
          <polyline
            key={k}
            points={initialLines[index]}
            id={k === 0 ? `${id}-core` : undefined}
            strokeWidth={k === 0 ? 2.45 : 1.25}
            opacity={k === 0 ? 1 : 0.7 - 0.39 * Math.abs(k)}
          />
        ))}
      </g>
      <use
        href={`#${id}-core`}
        fill="none"
        stroke={`url(#${id})`}
        opacity=".85"
        style={{ filter: "blur(5px)" }}
      />
    </svg>
  );
}

export default function VoiceTide({
  level = 0,
  peaks,
  progress = 0,
  paused = false,
  state = "idle",
  className,
  ...props
}: VoiceTideProps) {
  const reduced = useReducedMotion();
  return (
    <div
      {...props}
      aria-hidden="true"
      className={cn(
        "flex h-16 w-56 items-center justify-center gap-1",
        className
      )}
    >
      {peaks?.length ? (
        bars.map((index) => {
          const peak =
            peaks[Math.floor((index * (peaks.length - 1)) / (bars.length - 1))];
          return (
            <motion.span
              key={index}
              className={cn(
                "h-full w-1 rounded-full bg-linear-to-b from-info via-brand to-warning",
                index >= unit(progress) * bars.length && "opacity-40"
              )}
              initial={false}
              animate={{ scaleY: Math.max(0.08, unit(peak)) }}
              transition={
                reduced
                  ? DURATION_INSTANT
                  : { duration: DURATION.fast, ease: EASE_IN_OUT }
              }
            />
          );
        })
      ) : (
        <Signal mode={state} level={unit(level)} paused={paused} />
      )}
    </div>
  );
}
