"use client";

import { cn } from "@repo/smoothui-utils";
import { Check } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export type NotchedOptionProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "children"
> & {
  label: string;
  description: string;
  price?: string;
};

const check = 32;
const radius = check / 2 + 5;
const corner = radius * Math.SQRT2;
type Point = readonly [number, number];
type Curve = readonly [Point, Point, Point];
const edge = 2;
const center = corner + edge;
const polar = (x: number, y: number, r: number, a: number): Point => [
  x + r * Math.cos(a),
  y + r * Math.sin(a),
];
function curve(cx: number, cy: number, r: number, a: number, b: number): Curve {
  const scale = (4 / 3) * Math.tan((b - a) / 4) * r;
  const from = polar(cx, cy, r, a);
  const to = polar(cx, cy, r, b);
  return [
    [from[0] - Math.sin(a) * scale, from[1] + Math.cos(a) * scale],
    [to[0] + Math.sin(b) * scale, to[1] - Math.cos(b) * scale],
    to,
  ];
}
const plain = Array.from({ length: 4 }, (_, i) =>
  curve(
    20,
    20,
    18,
    Math.PI + (i * Math.PI) / 8,
    Math.PI + ((i + 1) * Math.PI) / 8,
  ),
);
const enter = polar(center, center, radius, Math.PI * 0.75);
const exit = polar(center, center, radius, -Math.PI * 0.25);
const sculpted: readonly Curve[] = [
  [[2, 52], [enter[0] - 9, enter[1] - 9], enter],
  curve(center, center, radius, Math.PI * 0.75, Math.PI * 0.25),
  curve(center, center, radius, Math.PI * 0.25, -Math.PI * 0.25),
  [
    [exit[0] - 9, exit[1] - 9],
    [52, 2],
    [64, 2],
  ],
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function outline(width: number, height: number, t: number) {
  const w = width - 2;
  const h = height - 2;
  const shoulder = mix(20, 64, t);
  let d = `M2 ${shoulder}`;
  for (const [i, segment] of sculpted.entries()) {
    const base = plain[i];
    if (!base) {
      continue;
    }
    d += ` C${segment
      .map(([x, y], j) => {
        const [a, b] = base[j] ?? [x, y];
        return `${mix(a, x, t)} ${mix(b, y, t)}`;
      })
      .join(" ")}`;
  }
  return `${d} H${w - 16} Q${w} 2 ${w} 18 V${h - 16} Q${w} ${h} ${w - 16} ${h} H18 Q2 ${h} 2 ${h - 16} Z`;
}

export default function NotchedOption({
  label,
  description,
  price,
  className,
  checked,
  defaultChecked,
  onChange,
  ...props
}: NotchedOptionProps) {
  const [internal, setInternal] = useState(defaultChecked ?? false);
  const active = checked ?? internal;
  const reduced = useReducedMotion();
  const box = useRef<HTMLLabelElement>(null);
  const [dimensions, setDimensions] = useState({ height: 115, width: 330 });
  const shape = useMotionValue(active ? 1 : 0);
  const path = useTransform(shape, (t) =>
    outline(dimensions.width, dimensions.height, Math.max(0, Math.min(1, t))),
  );
  const notchHighlight = useTransform(shape, [0, 1], [0, 1]);
  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = element;
      setDimensions((old) =>
        old.width === width && old.height === height ? old : { height, width },
      );
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (reduced) {
      shape.set(active ? 1 : 0);
      return;
    }
    const task = animate(shape, active ? 1 : 0, {
      damping: 23,
      mass: 0.72,
      restDelta: 0.001,
      stiffness: 285,
      type: "spring",
    });
    return () => task.stop();
  }, [active, reduced, shape]);
  return (
    <label
      className={cn(
        "relative block min-h-32 w-full max-w-sm cursor-pointer px-6 pt-17 pb-5 text-foreground has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        className,
      )}
      ref={box}
    >
      <input
        {...props}
        checked={active}
        className="peer sr-only"
        type="checkbox"
        onChange={(event) => {
          setInternal(event.currentTarget.checked);
          onChange?.(event);
        }}
      />
      <svg
        aria-hidden="true"
        data-notch-outline="svg"
        className="pointer-events-none absolute inset-0 h-full w-full text-foreground/30 peer-focus-visible:text-ring peer-aria-invalid:text-destructive peer-focus-visible:[&>path]:stroke-4 peer-focus-visible:[&>path]:stroke-current peer-aria-invalid:[&>path]:stroke-current"
      >
        <motion.path
          d={path}
          fill="var(--color-card)"
          stroke="currentColor"
          strokeWidth="2"
        />
        <motion.path
          d={path}
          fill="var(--color-brand)"
          fillOpacity=".10"
          stroke="var(--color-brand)"
          strokeWidth="2"
          style={{ opacity: notchHighlight }}
        />
      </svg>
      <motion.span
        aria-hidden="true"
        className={cn(
          "absolute grid size-8 place-items-center rounded-full border border-input bg-card text-brand",
          active && "border-brand bg-brand text-on-brand",
        )}
        style={{ left: corner + 2 - check / 2, top: corner + 2 - check / 2 }}
        animate={{ scale: active ? 1 : 0.85 }}
        initial={false}
        transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
      >
        <motion.span
          aria-hidden="true"
          animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.6 }}
          initial={false}
          transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
        >
          <Check className="size-4" strokeWidth="2.6" />
        </motion.span>
      </motion.span>
      {price ? (
        <span className="absolute top-6 right-6 font-semibold text-xs tabular-nums">
          {price}
        </span>
      ) : null}
      <span className="relative block font-semibold text-sm">{label}</span>
      <span className="relative mt-1 block text-muted-foreground text-xs">
        {description}
      </span>
    </label>
  );
}
