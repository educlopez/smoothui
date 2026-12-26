"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import { EASE_LINEAR, EASE_OUT } from "../../lib/animation";

export type BowSliderProps = Omit<
  ComponentPropsWithRef<"input">,
  "min" | "max" | "step" | "type" | "value" | "defaultValue" | "onChange"
> & {
  defaultValue?: number;
  label: string;
  onValueChange?: (value: number) => void;
};

const START = 22;
const END = 378;
const BASE = 90;
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const project = (value: number) => START + ((END - START) * value) / 100;
const percent = (point: number) =>
  Math.round(((point - START) / (END - START)) * 100);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const relaxation = (time: number) => (1 + 18 * time) * Math.exp(-18 * time);
const arcTime = (stretch: number) => 0.31 + Math.abs(stretch) * 0.0016;
const arcPeak = (y: number, stretch: number) =>
  Math.min(BASE, y) - (22 + Math.abs(stretch) * 0.94);

function support(point: number, hinge: number, deflection: number) {
  const ratio =
    point <= hinge
      ? (point - START) / Math.max(1, hinge - START)
      : (END - point) / Math.max(1, END - hinge);
  return BASE + deflection * clamp(ratio, 0, 1);
}

function sampleRelease(
  time: number,
  origin: number,
  destination: number,
  hinge: number,
  stretch: number,
) {
  const duration = arcTime(stretch);
  const from = support(origin, hinge, stretch);
  const control = arcPeak(from, stretch);
  const contact = support(destination, hinge, stretch * relaxation(duration));
  if (time < duration) {
    const t = time / duration;
    const px = mix(origin, destination, t);
    const deflection = stretch * relaxation(time);
    const py = mix(mix(from, control, t), mix(control, contact, t), t);
    return { deflection, px, py: Math.min(py, support(px, hinge, deflection)) };
  }
  const elapsed = time - duration;
  const speed = (2 * (contact - control)) / duration;
  const deflection =
    stretch * relaxation(time) +
    Math.min(7, speed * 0.015) *
      Math.exp(-15 * elapsed) *
      Math.sin(28 * elapsed);
  const gravity = 2200;
  let bounceSpeed = speed * 0.39;
  let local = elapsed;
  for (
    let impact = 0;
    impact < 3 && local >= (2 * bounceSpeed) / gravity;
    impact++
  ) {
    local -= (2 * bounceSpeed) / gravity;
    bounceSpeed *= 0.35;
  }
  const lift =
    local < (2 * bounceSpeed) / gravity
      ? local * (bounceSpeed - (gravity * local) / 2)
      : 0;
  return {
    deflection,
    px: destination,
    py: support(destination, hinge, deflection) - Math.max(0, lift),
  };
}

export default function BowSlider({
  className,
  defaultValue = 28,
  disabled,
  label,
  onValueChange,
  ...props
}: BowSliderProps) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(clamp(defaultValue, 0, 100));
  const [pointerMode, setPointerMode] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const pointer = useRef<number | null>(null);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const committed = useRef(value);
  const anchor = useRef(project(value));
  const x = useMotionValue(project(value));
  const hingeX = useMotionValue(project(value));
  const sag = useMotionValue(0);
  const held = useMotionValue(false);
  const flight = useMotionValue<number | null>(null);
  const ghostX = useMotionValue(project(value));
  const foot = useTransform(() => support(x.get(), hingeX.get(), sag.get()));
  const markerY = useTransform(() => flight.get() ?? foot.get());
  const hingeY = useTransform(() => BASE + sag.get());
  const track = useTransform(
    () => `M${START} ${BASE} L${hingeX.get()} ${hingeY.get()} L${END} ${BASE}`,
  );
  const fill = useTransform(() => {
    const base = `M${START} ${BASE}`;
    return x.get() <= hingeX.get()
      ? `${base} L${x.get()} ${foot.get()}`
      : `${base} L${hingeX.get()} ${hingeY.get()} L${x.get()} ${foot.get()}`;
  });
  const ghostOpacity = useTransform(() =>
    held.get() ? Math.min(1, Math.abs(sag.get()) / 23) : 0,
  );
  const ghostY = useTransform(() =>
    support(
      ghostX.get(),
      hingeX.get(),
      sag.get() * relaxation(arcTime(sag.get())),
    ),
  );
  const arc = useTransform(
    () =>
      `M${x.get()} ${foot.get()} Q${(x.get() + ghostX.get()) / 2} ${arcPeak(foot.get(), sag.get())} ${ghostX.get()} ${ghostY.get()}`,
  );

  useEffect(() => () => animation.current?.stop(), []);
  function update(next: number) {
    setValue(next);
    if (committed.current !== next) {
      committed.current = next;
      onValueChange?.(next);
    }
  }
  function settle(cancel: boolean) {
    if (pointer.current === null) {
      return;
    }
    pointer.current = null;
    held.set(false);
    const final = cancel ? committed.current : percent(ghostX.get());
    update(final);
    const target = project(final);
    const from = sag.get();
    const previous = x.get();
    const hinge = hingeX.get();
    animation.current?.stop();
    flight.set(null);
    const finish = () => {
      sag.set(0);
      x.set(target);
      flight.set(null);
    };
    if (reduced) {
      finish();
      return;
    }
    const launches = !cancel && Math.abs(from) > 8;
    const duration = launches ? 0.94 : 0.29;
    animation.current = animate(0, duration, {
      duration,
      ease: launches ? EASE_LINEAR : EASE_OUT,
      onComplete: finish,
      onUpdate: (time) => {
        if (launches) {
          const pose = sampleRelease(time, previous, target, hinge, from);
          x.set(pose.px);
          sag.set(pose.deflection);
          flight.set(pose.py);
        } else {
          const fraction = time / duration;
          x.set(mix(previous, target, fraction));
          sag.set(from * (1 - fraction));
        }
      },
    });
  }
  function move(clientX: number, clientY: number) {
    const bounds = svg.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }
    const px = clamp(
      ((clientX - bounds.left) / bounds.width) * 400,
      START,
      END,
    );
    const py = clamp(
      ((clientY - bounds.top) / bounds.height) * 180 - BASE,
      -67,
      67,
    );
    const amount = Math.max(0, Math.abs(py) - 7) * Math.sign(py);
    const direction = px < anchor.current - 0.5 ? -1 : 1;
    const lag =
      direction *
      Math.min(Math.abs(px - anchor.current), 51, Math.abs(amount) * 0.76);
    x.set(reduced ? px : clamp(px - lag, START, END));
    hingeX.set(px);
    sag.set(reduced ? 0 : amount);
    const projected = reduced
      ? px
      : clamp(px + direction * Math.abs(amount) * 0.54, START, END);
    const next = percent(projected);
    ghostX.set(project(next));
    setValue(next);
  }
  return (
    <div
      className={cn(
        "relative w-full max-w-lg text-foreground has-disabled:opacity-50",
        className,
      )}
      data-bow-slider=""
    >
      <svg
        aria-hidden="true"
        ref={svg}
        className="block w-full overflow-visible text-brand"
        viewBox="0 0 400 180"
        fill="none"
      >
        <motion.path
          data-bow-track=""
          d={track}
          stroke="var(--color-muted-foreground)"
          strokeOpacity=".58"
          strokeWidth="1.5"
        />
        <circle
          cx={START}
          cy={BASE}
          r="2"
          fill="var(--color-muted-foreground)"
        />
        <circle cx={END} cy={BASE} r="2" fill="var(--color-muted-foreground)" />
        <motion.path
          d={fill}
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <motion.path
          d={arc}
          style={{ opacity: ghostOpacity }}
          stroke="currentColor"
          strokeDasharray="2 4"
          strokeLinecap="round"
        />
        <motion.circle
          cx={ghostX}
          cy={ghostY}
          r="8"
          style={{ opacity: ghostOpacity }}
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <motion.circle
          cx={hingeX}
          cy={hingeY}
          r="3"
          style={{ opacity: ghostOpacity }}
          fill="var(--color-foreground)"
        />
        <motion.circle
          data-bow-marker=""
          cx={x}
          cy={markerY}
          r="6"
          fill="currentColor"
        />
      </svg>
      <input
        {...props}
        aria-label={label}
        className="peer absolute inset-x-0 top-[calc(50%-22px)] z-10 m-0 h-11 w-full cursor-grab touch-none opacity-0 enabled:active:cursor-grabbing disabled:cursor-not-allowed"
        disabled={disabled}
        min="0"
        max="100"
        step="1"
        type="range"
        value={value}
        onChange={(event) => {
          if (pointer.current !== null) {
            return;
          }
          animation.current?.stop();
          flight.set(null);
          sag.set(0);
          const next = event.currentTarget.valueAsNumber;
          x.set(project(next));
          ghostX.set(project(next));
          update(next);
        }}
        onKeyDown={(event) => {
          setPointerMode(false);
          props.onKeyDown?.(event);
          if (event.key === "Escape") {
            settle(true);
          }
        }}
        onLostPointerCapture={() => settle(true)}
        onPointerCancel={() => settle(true)}
        onPointerDown={(event) => {
          props.onPointerDown?.(event);
          if (
            disabled ||
            event.defaultPrevented ||
            event.button !== 0 ||
            !event.isPrimary
          ) {
            return;
          }
          event.preventDefault();
          setPointerMode(true);
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          animation.current?.stop();
          flight.set(null);
          anchor.current = x.get();
          pointer.current = event.pointerId;
          held.set(true);
          move(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          props.onPointerMove?.(event);
          if (!disabled && pointer.current === event.pointerId) {
            move(event.clientX, event.clientY);
          }
        }}
        onPointerUp={(event) => {
          props.onPointerUp?.(event);
          if (pointer.current === event.pointerId) {
            settle(Boolean(disabled || event.defaultPrevented));
          }
        }}
      />
      <span
        className={cn(
          "focus-ring pointer-events-none absolute inset-x-1 top-[calc(50%-22px)] h-11 rounded-full",
          !pointerMode &&
            "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/80",
        )}
      />
    </div>
  );
}
