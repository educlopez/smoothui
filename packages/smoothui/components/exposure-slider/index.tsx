"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

export interface ExposureSliderProps {
  accentColor?: string;
  className?: string;
  defaultValue?: number;
  /** Accessible name of the ruler. */
  label?: string;
  max?: number;
  min?: number;
  onChange?: (value: number) => void;
  showIndicator?: boolean;
  step?: number;
}

const NOTCH_WIDTH = 13;
const VISIBLE_TICKS = 24;
const SPRING_CONFIG = { damping: 30, mass: 0.5, stiffness: 300 };
const DEFAULT_ACCENT = "var(--color-brand)";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const ExposureSlider = ({
  min = -20,
  max = 20,
  step = 1,
  defaultValue = 0,
  label = "Exposure",
  onChange,
  showIndicator = true,
  accentColor,
  className,
}: ExposureSliderProps) => {
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pointerFocus, setPointerFocus] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    offset: number;
    index: number;
  } | null>(null);
  const lower = Number.isFinite(min) ? min : -20;
  const upper = Number.isFinite(max)
    ? Math.max(lower, max)
    : Math.max(lower, 20);
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const last = Math.max(
    0,
    Math.round(Math.floor((upper - lower) / increment + 1e-8)),
  );
  const [storedIndex, setStoredIndex] = useState(() =>
    Number.isFinite(defaultValue)
      ? clamp(Math.round((defaultValue - lower) / increment), 0, last)
      : 0,
  );
  const index = clamp(storedIndex, 0, last);
  const latestIndex = useRef(index);
  const toValue = (i: number) =>
    Number((lower + i * increment).toPrecision(12));
  const rawX = useMotionValue(-index * NOTCH_WIDTH);
  const springX = useSpring(rawX, SPRING_CONFIG);
  const x = reduce ? rawX : springX;
  const displayValue = useTransform(x, (left) =>
    toValue(clamp(Math.round(-left / NOTCH_WIDTH), 0, last)),
  );
  const normalizedValue = useTransform(x, (left) => {
    const value = toValue(clamp(Math.round(-left / NOTCH_WIDTH), 0, last));
    const neutral = clamp(0, lower, upper);
    const span = value >= neutral ? upper - neutral : neutral - lower;
    return span > 0 ? clamp((value - neutral) / span, -1, 1) : 0;
  });

  useEffect(() => {
    if (!drag.current) {
      latestIndex.current = index;
      rawX.set(-index * NOTCH_WIDTH);
    }
  }, [index, rawX]);

  const setIndex = (next: number) => {
    if (latestIndex.current !== next) {
      latestIndex.current = next;
      setStoredIndex(next);
      onChange?.(toValue(next));
    }
  };

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || last === 0) {
      return;
    }
    event.preventDefault();
    setPointerFocus(true);
    inputRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      index: latestIndex.current,
      offset: rawX.get(),
      x: event.clientX,
    };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (active?.id !== event.pointerId) {
      return;
    }
    const offset = clamp(
      active.offset + event.clientX - active.x,
      -last * NOTCH_WIDTH,
      0,
    );
    rawX.set(offset);
    setIndex(clamp(Math.round(-offset / NOTCH_WIDTH), 0, last));
  };

  const finish = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const active = drag.current;
    if (active?.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    if (cancelled) {
      setIndex(clamp(active.index, 0, last));
    }
    rawX.set(-latestIndex.current * NOTCH_WIDTH);
  };

  const firstTick = Math.max(0, index - VISIBLE_TICKS);
  const lastTick = Math.min(last, index + VISIBLE_TICKS);

  return (
    <div
      className={cn(
        "flex w-full max-w-[500px] flex-col items-center gap-4 text-foreground",
        className,
      )}
      style={{ "--es-accent": accentColor ?? DEFAULT_ACCENT } as CSSProperties}
    >
      {showIndicator ? (
        <ProgressCircle
          displayValue={displayValue}
          normalizedValue={normalizedValue}
        />
      ) : null}
      <div className="relative h-12 w-full">
        <input
          aria-label={label}
          aria-valuetext={String(toValue(index))}
          className="peer pointer-events-none absolute inset-0 size-full opacity-0"
          disabled={last === 0}
          max={toValue(last)}
          min={lower}
          onBlur={() => setPointerFocus(false)}
          onKeyDown={() => setPointerFocus(false)}
          onChange={(event) => {
            const next = clamp(
              Math.round(
                (event.currentTarget.valueAsNumber - lower) / increment,
              ),
              0,
              last,
            );
            setIndex(next);
            rawX.set(-next * NOTCH_WIDTH);
          }}
          ref={inputRef}
          step={increment}
          type="range"
          value={toValue(index)}
        />
        <div
          aria-hidden="true"
          className="relative h-full w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
          onLostPointerCapture={(event) => finish(event, true)}
          onPointerCancel={(event) => finish(event, true)}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={(event) => finish(event, false)}
          style={{
            maskImage:
              "linear-gradient(to right, transparent, currentColor 20%, currentColor 80%, transparent)",
          }}
        >
          <motion.ul
            className="absolute inset-y-0 my-0 list-none p-0"
            style={{ left: `calc(50% - ${NOTCH_WIDTH / 2}px)`, x }}
          >
            {Array.from({ length: lastTick - firstTick + 1 }, (_, slot) => {
              const tick = slot + firstTick;
              return <Notch index={tick} key={tick} x={x} />;
            })}
          </motion.ul>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "-translate-1/2 pointer-events-none absolute top-1/2 left-1/2 h-10 w-px rounded-full opacity-0 outline outline-2 outline-ring outline-offset-2",
            !pointerFocus && "peer-focus-visible:opacity-100",
          )}
          data-exposure-focus=""
        />
      </div>
    </div>
  );
};

/** Individual notch mark in the ticker */
const Notch = ({ index, x }: { index: number; x: MotionValue<number> }) => {
  // Distance from center in notch units
  const distance = useTransform(x, (latest) => {
    const currentCenter = -latest / NOTCH_WIDTH;
    return Math.abs(index - currentCenter);
  });

  const opacity = useTransform(distance, [0, 1, 3], [1, 0.6, 0.3]);
  const clipTop = useTransform(distance, [0, 1, 2], [0, 30, 50]);
  const clipPath = useTransform(clipTop, (v) => `inset(${v}% 0px 0px)`);

  const isCenter = useTransform(distance, (d) => d < 0.5);
  const bg = useTransform(isCenter, (center) =>
    center ? "var(--es-accent)" : "currentColor",
  );

  return (
    <li
      className="absolute top-1/2 -translate-y-1/2"
      style={{ left: index * NOTCH_WIDTH }}
    >
      <div style={{ padding: "0 5px" }}>
        <motion.div
          className="rounded-sm"
          style={{
            backgroundColor: bg,
            clipPath,
            height: 40,
            opacity,
            width: 3,
            willChange: "clip-path, opacity",
          }}
        />
      </div>
    </li>
  );
};

/** SVG progress ring showing positive/negative value */
const ProgressCircle = ({
  normalizedValue,
  displayValue,
}: {
  normalizedValue: MotionValue<number>;
  displayValue: MotionValue<number>;
}) => {
  // Positive arc (right side, 0 to 1)
  const positiveDash = useTransform(normalizedValue, (v) =>
    v > 0 ? `${v} ${1 - v}` : "0 1",
  );

  // Negative arc (left side, mirrored)
  const negativeDash = useTransform(normalizedValue, (v) =>
    v < 0 ? `${-v} ${1 + v}` : "0 1",
  );

  // Color: accent when non-zero, foreground when zero
  const color = useTransform(normalizedValue, (v) =>
    Math.abs(v) > 0.01 ? "var(--es-accent)" : "currentColor",
  );

  return (
    <div
      aria-hidden="true"
      className="relative flex size-16 items-center justify-center"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
      >
        {/* Background ring */}
        <circle
          cx="50"
          cy="50"
          fill="currentColor"
          fillOpacity={0.067}
          r="48"
          stroke="currentColor"
          strokeOpacity={0.3}
          strokeWidth="3"
        />
        {/* Positive indicator */}
        <motion.circle
          cx="50"
          cy="50"
          fill="none"
          pathLength={1}
          r="48"
          stroke="var(--es-accent)"
          strokeDasharray={positiveDash}
          strokeDashoffset={0}
          strokeWidth="3"
          style={{
            transform: "rotate(-90deg)",
            transformBox: "fill-box",
            transformOrigin: "50% 50%",
          }}
        />
        {/* Negative indicator */}
        <motion.circle
          cx="50"
          cy="50"
          fill="none"
          pathLength={1}
          r="48"
          stroke="var(--es-accent)"
          strokeDasharray={negativeDash}
          strokeDashoffset={0}
          strokeWidth="3"
          style={{
            transform: "scaleX(-1) rotate(-90deg)",
            transformBox: "fill-box",
            transformOrigin: "50% 50%",
          }}
        />
      </svg>
      <motion.span className="absolute font-semibold text-lg" style={{ color }}>
        {displayValue}
      </motion.span>
    </div>
  );
};

export default ExposureSlider;
