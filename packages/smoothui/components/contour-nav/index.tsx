"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  cancelFrame,
  frame,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { EASE_IN_OUT, EASE_OUT, SPRING_DEFAULT } from "../../lib/animation";
import { makeRail } from "./rail";

export interface ContourNavItem {
  /** Anchor or route, or omit to render a button. */
  href?: string;
  label: string;
  value: string;
}
export type ContourNavProps = Omit<
  ComponentPropsWithRef<"nav">,
  "children" | "onSelect"
> & {
  items: readonly ContourNavItem[];
  /** Active section, for a controlled scrollspy or router. */
  current?: string;
  defaultCurrent?: string;
  onSelect?: (value: string) => void;
  heading?: string;
};

const release = { duration: 0.09, ease: EASE_OUT, type: "tween" } as const;
const travel = { duration: 0.22, ease: EASE_IN_OUT, type: "tween" } as const;
const settle = { ...SPRING_DEFAULT, bounce: 0, duration: 0.18 };
const hoverSpring = { ...SPRING_DEFAULT, bounce: 0, duration: 0.23 };

export default function ContourNav({
  items,
  current,
  defaultCurrent,
  onSelect,
  heading = "On this page",
  className,
  ...props
}: ContourNavProps) {
  const [picked, setPicked] = useState(defaultCurrent);
  const selected = current ?? picked ?? items[0]?.value;
  const id = useId();
  const reduced = useReducedMotion();
  const list = useRef<HTMLUListElement>(null);
  const rows = useRef<{ value: string; centre: number; height: number }[]>([]);
  const size = useRef(0);
  const target = useRef<{ centre: number; height: number } | undefined>(
    undefined,
  );
  const hovered = useRef(false);
  const active = useMotionValue(0);
  const bend = useMotionValue(1);
  const span = useMotionValue(0);
  const hover = useSpring(0, hoverSpring);
  const amount = useSpring(0, hoverSpring);
  const thickness = useMotionValue(0);
  const offset = useMotionValue(0);
  const path = useMotionValue("M 2 0 L 2 0");
  const paint = useCallback(() => {
    const height = span.get();
    const centre = active.get();
    const shape = Math.max(0, Math.min(1, bend.get()));
    const pointer = hover.get();
    const destination = target.current;
    // Let selection own its row, then ease hover back in past its edge.
    const hoverGain = destination
      ? Math.max(
          0,
          Math.min(
            1,
            (Math.abs(pointer - destination.centre) - destination.height / 2) /
              Math.max(1, destination.height / 4),
          ),
        )
      : 1;
    offset.set(centre - height / 2);
    thickness.set(height);
    path.set(
      makeRail({
        active: centre,
        height: size.current,
        hover: pointer,
        hoverStrength: amount.get() * 0.72 * shape * hoverGain,
        span: height * 0.57,
        strength: 0.8 * shape,
      }),
    );
  }, [active, amount, bend, hover, offset, path, span, thickness]);
  const queuePaint = useCallback(() => {
    frame.preRender(paint);
  }, [paint]);
  useMotionValueEvent(active, "change", queuePaint);
  useMotionValueEvent(bend, "change", queuePaint);
  useMotionValueEvent(span, "change", queuePaint);
  useMotionValueEvent(hover, "change", queuePaint);
  useMotionValueEvent(amount, "change", queuePaint);

  useEffect(
    () => () => {
      active.stop();
      bend.stop();
      span.stop();
    },
    [active, bend, span],
  );

  useEffect(() => {
    const host = list.current;
    if (!(host && items.length)) {
      size.current = 0;
      target.current = undefined;
      active.stop();
      bend.jump(1);
      span.jump(0);
      paint();
      return;
    }
    const measure = () => {
      const origin = host.getBoundingClientRect();
      size.current = origin.height;
      rows.current = Array.from(host.children).flatMap((node) => {
        const value = node.getAttribute("data-contour-row");
        if (value === null) {
          return [];
        }
        const rect = node.getBoundingClientRect();
        return [
          {
            centre: rect.top - origin.top + rect.height / 2,
            height: rect.height,
            value,
          },
        ];
      });
      const previous = target.current;
      const row = rows.current.find((entry) => entry.value === selected);
      target.current = row;
      if (!row) {
        active.stop();
        bend.jump(1);
        span.jump(0);
      } else if (!previous || reduced) {
        active.jump(row.centre);
        bend.jump(1);
        span.jump(row.height);
      } else {
        if (Math.abs(previous.centre - row.centre) > 0.1) {
          animate(bend, 0, release);
          animate(active, row.centre, {
            ...travel,
            onComplete: () => {
              animate(bend, 1, settle);
            },
          });
        }
        if (Math.abs(previous.height - row.height) > 0.1) {
          animate(span, row.height, travel);
        }
      }
      if (reduced) {
        amount.jump(0);
      }
      paint();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    for (const child of host.children) {
      observer.observe(child);
    }
    measure();
    return () => {
      observer.disconnect();
      cancelFrame(paint);
    };
  }, [active, amount, bend, items, paint, reduced, selected, span]);

  function clear() {
    hovered.current = false;
    amount.set(0);
  }

  return (
    <nav
      {...props}
      aria-labelledby={
        props["aria-label"]
          ? props["aria-labelledby"]
          : (props["aria-labelledby"] ?? id)
      }
      className={cn("min-w-0", className)}
      onPointerMove={(event) => {
        props.onPointerMove?.(event);
        const host = list.current;
        if (
          reduced ||
          !host ||
          (event.pointerType !== "mouse" && event.pointerType !== "pen")
        ) {
          return;
        }
        const rect = host.getBoundingClientRect();
        const position = event.clientY - rect.top;
        if (
          position < 0 ||
          position > rect.height ||
          event.clientX < rect.left ||
          event.clientX > rect.right
        ) {
          if (hovered.current) {
            clear();
          }
          return;
        }
        if (hovered.current) {
          hover.set(position);
        } else {
          hover.jump(position);
          amount.set(1);
          hovered.current = true;
        }
      }}
      onPointerLeave={(event) => {
        props.onPointerLeave?.(event);
        clear();
      }}
    >
      <div className="mb-3 font-medium text-foreground text-sm" id={id}>
        {heading}
      </div>
      <div className="relative">
        <svg
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute inset-y-0 start-0 h-full w-4 overflow-visible rtl:-scale-x-100"
        >
          <defs>
            <clipPath id={`${id}-active`}>
              <motion.rect x={0} y={offset} width={16} height={thickness} />
            </clipPath>
          </defs>
          <motion.path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-border"
          />
          <motion.path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            clipPath={`url(#${id}-active)`}
            className="text-brand"
          />
        </svg>
        <ul className="m-0 list-none p-0" ref={list}>
          {items.map((item) => {
            const isActive = selected === item.value;
            const style = cn(
              "focus-ring state-transition flex min-h-10 items-center rounded-md ps-4 pe-2 text-start text-sm outline-none md:min-h-8",
              isActive
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            );
            const select = () => {
              setPicked(item.value);
              onSelect?.(item.value);
            };
            return (
              <li data-contour-row={item.value} key={item.value}>
                {item.href ? (
                  <a
                    aria-current={isActive ? "location" : undefined}
                    className={style}
                    href={item.href}
                    onClick={select}
                  >
                    {item.label}
                  </a>
                ) : (
                  <button
                    aria-pressed={isActive}
                    className={cn(style, "w-full")}
                    onClick={select}
                    type="button"
                  >
                    {item.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
