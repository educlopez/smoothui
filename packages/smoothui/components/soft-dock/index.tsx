"use client";

import { cn } from "@repo/smoothui-utils";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface SoftDockItem {
  icon: ReactNode;
  id: string;
  text: string;
}
export interface SoftDockProps {
  className?: string;
  items: readonly SoftDockItem[];
  onSelect?: (id: string) => void;
}

export default function SoftDock({
  items,
  className,
  onSelect,
}: SoftDockProps) {
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const surface = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const at = scrub ?? hover ?? focus;
  const id = useId();
  const reduced = useReducedMotion();
  const shown = items.slice(0, 6);
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.24, ease: EASE_OUT };
  const x = (n: number) => 38 + n * 45;
  const width = x(Math.max(0, shown.length - 1)) + 38;
  const lens = useSpring(38, { damping: 32, mass: 0.8, stiffness: 440 });
  const position = useTransform(lens, (value) => `${(100 * value) / width}%`);
  const follow = (value: number, active = true) => {
    if (reduced || !active) {
      lens.jump(value);
    } else {
      lens.set(value);
    }
  };
  const measure = (event: PointerEvent<HTMLButtonElement>) => {
    const bounds = surface.current?.getBoundingClientRect();
    const local = bounds
      ? ((event.clientX - bounds.left) * width) / bounds.width
      : x(at ?? 0);
    return Math.max(x(0), Math.min(x(Math.max(0, shown.length - 1)), local));
  };
  const nearest = (value: number) => Math.round((value - x(0)) / 45);
  const select = (i: number) => {
    const item = shown[i];
    if (item) {
      setPicked(item.id);
      onSelect?.(item.id);
    }
  };

  return (
    <nav
      aria-label="Quick navigation"
      className={cn("relative h-[5.5rem] w-full", className)}
      data-soft-dock-active={at === null ? undefined : shown[at]?.id}
      data-soft-dock-dragging={scrub !== null}
      onPointerLeave={() => {
        if (!drag.current) {
          setHover(null);
        }
      }}
      ref={surface}
      style={{ maxWidth: width }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        viewBox={`0 0 ${width} 88`}
      >
        <defs>
          <filter height="240%" id={id} width="140%" x="-20%" y="-70%">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="3.5"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
            />
          </filter>
        </defs>
        <g className="fill-foreground" filter={`url(#${id})`} opacity=".11">
          <rect height="24" rx="12" width={width - 63} x="31.5" y="23" />
          {shown.map((item, i) => (
            <motion.circle
              animate={{
                cx: x(i) + (at === null ? 0 : Math.sign(i - at) * 4),
                r: i === at ? 26 : 18,
              }}
              cy="35"
              initial={false}
              key={item.id}
              transition={transition}
            />
          ))}
        </g>
      </svg>
      <AnimatePresence>
        {at === null ? null : (
          <motion.span
            aria-hidden="true"
            animate={{ opacity: 1, scale: 1 }}
            data-soft-dock-thumb=""
            className="pointer-events-none absolute top-[0.625rem] z-[1] size-[3.125rem] rounded-full border border-border bg-card shadow-sm"
            exit={{ opacity: 0, scale: reduced ? 1 : 0.88 }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.88 }}
            style={{ left: position, marginLeft: -25 }}
            transition={transition}
          />
        )}
      </AnimatePresence>
      {shown.map((item, i) => (
        <motion.button
          animate={{ x: at === null ? 0 : Math.sign(i - at) * 4 }}
          aria-current={picked === item.id ? "page" : undefined}
          aria-label={item.text}
          className="focus-ring absolute top-[0.6875rem] grid size-12 cursor-grab touch-pan-y place-items-center rounded-full text-foreground outline-none active:cursor-grabbing [&_svg]:size-[1.12rem]"
          data-soft-dock={item.id}
          initial={false}
          key={item.id}
          onBlur={() => setFocus(null)}
          onClick={(event) => {
            if (suppressClick.current && event.detail > 0) {
              suppressClick.current = false;
              return;
            }
            select(i);
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) {
              return;
            }
            suppressClick.current = false;
            drag.current = {
              id: event.pointerId,
              moved: false,
              x: event.clientX,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const gesture = drag.current;
            if (gesture?.id !== event.pointerId) {
              return;
            }
            gesture.moved ||= Math.abs(event.clientX - gesture.x) > 4;
            if (!gesture.moved) {
              return;
            }
            const value = measure(event);
            setScrub(nearest(value));
            follow(value);
          }}
          onPointerUp={(event) => {
            const gesture = drag.current;
            if (gesture?.id !== event.pointerId) {
              return;
            }
            drag.current = null;
            if (!gesture.moved) {
              return;
            }
            const index = nearest(measure(event));
            suppressClick.current = true;
            setScrub(null);
            const bounds = surface.current?.getBoundingClientRect();
            if (
              bounds &&
              (event.clientY < bounds.top - 20 ||
                event.clientY > bounds.bottom + 20)
            ) {
              setHover(null);
              if (focus !== null) {
                follow(x(focus));
              }
              return;
            }
            setHover(event.pointerType === "mouse" ? index : null);
            follow(x(index));
            select(index);
          }}
          onLostPointerCapture={() => {
            if (drag.current) {
              drag.current = null;
              setScrub(null);
              setHover(null);
              if (focus !== null) {
                follow(x(focus));
              }
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
            setScrub(null);
            setHover(null);
            if (focus !== null) {
              follow(x(focus));
            }
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) {
              follow(x(i), at !== null);
              setFocus(i);
            }
          }}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && !drag.current) {
              follow(x(i), at !== null);
              setHover(i);
            }
          }}
          style={{
            left: `${(100 * x(i)) / width}%`,
            marginLeft: -24,
            zIndex: at === i ? 3 : 2,
          }}
          transition={transition}
          type="button"
        >
          <span
            aria-hidden="true"
            className={cn(
              "state-transition relative grid size-8 place-items-center rounded-full",
              picked === item.id && at !== i && "bg-foreground text-background",
            )}
          >
            {item.icon}
          </span>
        </motion.button>
      ))}
      <AnimatePresence>
        {at === null ? null : (
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            style={{ left: position }}
            aria-hidden="true"
            className="pointer-events-none absolute top-[4.15rem] -translate-x-1/2 whitespace-nowrap text-foreground text-xs"
            exit={{ opacity: 0, y: reduced ? 0 : -4 }}
            initial={{
              opacity: 0,
              y: reduced ? 0 : -4,
            }}
            transition={transition}
          >
            {shown[at]?.text}
          </motion.span>
        )}
      </AnimatePresence>
    </nav>
  );
}
