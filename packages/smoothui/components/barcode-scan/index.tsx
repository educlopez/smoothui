"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useMotionValue } from "motion/react";
import {
  type ComponentPropsWithRef,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "../../lib/animation";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
import { ScanBeam } from "./beam";

export { ScanBeam, type ScanBeamProps } from "./beam";

export type BarcodeScanProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & {
  /** The text block that is swept along with the printed bars. */
  label: string;
  /** A readable caption; the bars are decorative, not a barcode encoder. */
  code?: string;
};

const BAR_WIDTHS = [4, 1, 3, 5, 2, 1, 4, 2, 3, 1, 2, 4, 1, 5, 2, 3, 1, 4];
const GAPS = [2, 4, 3, 5];
const BAR_HEIGHT = 64;
const CENTER = 0.5;
const HOVER_DELAY = 125;
const PULSE_DURATION = 0.4;
const CORNERS = [
  "top-0 left-0 border-t-2 border-l-2",
  "top-0 right-0 border-t-2 border-r-2",
  "bottom-0 right-0 border-r-2 border-b-2",
  "bottom-0 left-0 border-b-2 border-l-2",
];

const BARS = BAR_WIDTHS.reduce<{ width: number; x: number }[]>(
  (bars, width, index) => {
    const previous = bars.at(-1);
    const x = previous
      ? previous.x + previous.width + GAPS[(index - 1) % GAPS.length]
      : 0;
    bars.push({ width, x });
    return bars;
  },
  [],
);
const WIDTH = BARS.reduce(
  (width, bar) => Math.max(width, bar.x + bar.width),
  0,
);

function ScanFeedback({
  reduced,
  settle,
}: {
  reduced: boolean;
  settle: () => void;
}) {
  const timing = { duration: PULSE_DURATION, ease: EASE_OUT };
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-1 z-20"
      data-scan-confirmation=""
    >
      <motion.span
        animate={{ opacity: [0.42, 0.24, 0] }}
        className="absolute -inset-x-3 inset-y-0 bg-[radial-gradient(ellipse_at_center,var(--color-brand),transparent_73%)]"
        initial={{ opacity: 0 }}
        transition={timing}
      />
      <motion.span
        animate={{ opacity: 0, scale: reduced ? 1 : 1.08 }}
        className="absolute inset-0"
        initial={{ opacity: 0.88, scale: reduced ? 1 : 0.96 }}
        onAnimationComplete={settle}
        transition={timing}
      >
        {CORNERS.map((corner) => (
          <span
            className={cn("absolute size-[.37em] border-brand", corner)}
            key={corner}
          />
        ))}
      </motion.span>
    </span>
  );
}

export default function BarcodeScan({
  className,
  code = "42.08.17.26",
  label,
  onBlur,
  onClick,
  onFocus,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  onPointerMove,
  type = "button",
  ...props
}: BarcodeScanProps) {
  const position = useMotionValue(CENTER);
  const scanArea = useRef<HTMLSpanElement>(null);
  const reduced = useHydrationSafeReducedMotion();
  const [following, setFollowing] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pulse, setPulse] = useState<number | null>(null);
  const serial = useRef(0);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const track = (event: PointerEvent<HTMLButtonElement>) => {
    const box = (
      scanArea.current ?? event.currentTarget
    ).getBoundingClientRect();
    if (box.height) {
      position.set(
        Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
      );
    }
  };

  const clearHover = useCallback(() => {
    if (hoverTimer.current !== null) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }, []);

  useEffect(() => clearHover, [clearHover]);

  return (
    <button
      aria-label={`Scan ${label} barcode`}
      {...props}
      className={cn(
        "focus-ring relative isolate inline-flex max-w-full cursor-crosshair items-stretch gap-[.13em] rounded-sm outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      data-barcode-scan=""
      onBlur={(event) => {
        onBlur?.(event);
        setFocused(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!(event.currentTarget.disabled || event.defaultPrevented)) {
          if (event.detail === 0) {
            position.set(CENTER);
          }
          serial.current += 1;
          setPulse(serial.current);
        }
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.currentTarget.matches(":focus-visible")) {
          position.set(CENTER);
          setFocused(true);
        }
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!(event.currentTarget.disabled || event.defaultPrevented)) {
          track(event);
        }
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (
          event.defaultPrevented ||
          event.pointerType !== "mouse" ||
          props.disabled
        ) {
          return;
        }
        track(event);
        clearHover();
        hoverTimer.current = setTimeout(() => setFollowing(true), HOVER_DELAY);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (event.pointerType === "mouse") {
          clearHover();
          setFollowing(false);
        }
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (
          !(event.currentTarget.disabled || event.defaultPrevented) &&
          event.pointerType === "mouse"
        ) {
          track(event);
        }
      }}
      type={type}
    >
      <span className="grid min-w-0 place-items-center break-words bg-foreground px-[.22em] py-[.12em] text-background">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="relative block w-[2.4em] shrink-0 text-foreground"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible"
          fill="currentColor"
          preserveAspectRatio="none"
          viewBox={`0 0 ${WIDTH} ${BAR_HEIGHT}`}
        >
          {BARS.map(({ width, x }, i) => (
            <rect
              height={i === 8 || i === 9 ? BAR_HEIGHT + 5.5 : BAR_HEIGHT}
              key={x}
              width={width}
              x={x}
            />
          ))}
        </svg>
        <span className="absolute top-full right-0 mt-[.36em] font-mono text-[.2em] leading-none tracking-[.08em]">
          {code}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -inset-y-5 z-10"
        ref={scanArea}
      >
        <ScanBeam
          className="[--color-scan-core:var(--color-brand)] [--color-scan-glow:var(--color-brand)] [--color-scan-mid:var(--color-brand-light)] [--color-scan-tail:var(--color-brand-lighter)]"
          position={position}
          visible={!props.disabled && (following || focused || pulse !== null)}
        />
        {pulse === null ? null : (
          <ScanFeedback
            key={pulse}
            reduced={reduced}
            settle={() =>
              setPulse((current) => (current === pulse ? null : current))
            }
          />
        )}
      </span>
    </button>
  );
}
