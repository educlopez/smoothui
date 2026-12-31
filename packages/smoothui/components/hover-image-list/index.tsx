"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUpRight, ImageIcon } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  type FocusEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface HoverImageListItem {
  alt: string;
  href?: string;
  id: string;
  image: string;
  meta?: string;
  title: string;
}

export type HoverImageListRevealMode = "cursor" | "fixed";

export interface HoverImageListProps {
  className?: string;
  follow?: boolean;
  imageSize?: number;
  items: HoverImageListItem[];
  revealMode?: HoverImageListRevealMode;
}

const DEFAULT_IMAGE_SIZE = 240;
const FOLLOW = { damping: 27, stiffness: 275 };
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const HoverImageList = ({
  className,
  follow = true,
  imageSize = DEFAULT_IMAGE_SIZE,
  items,
  revealMode = "cursor",
}: HoverImageListProps) => {
  const reduce = useReducedMotion();
  const [pointer, setPointer] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [size, setSize] = useState(imageSize);
  const root = useRef<HTMLDivElement>(null);
  const moving = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tilt = useMotionValue(0);
  const springX = useSpring(x, FOLLOW);
  const springY = useSpring(y, FOLLOW);
  const springTilt = useSpring(tilt, FOLLOW);
  const last = useRef<{ t: number; x: number } | null>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const measure = () => {
      setSize(
        Math.max(
          0,
          Math.min(
            imageSize,
            node.clientWidth * 0.47,
            node.clientHeight * 0.82,
          ),
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [imageSize]);

  const reposition = (event: PointerEvent, snap = false) => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect || reduce || revealMode === "fixed") {
      return;
    }
    const localX = event.clientX - rect.left;
    const px = clamp(localX + 15, 0, Math.max(0, rect.width - size));
    const py = clamp(
      event.clientY - rect.top - size / 2,
      0,
      Math.max(0, rect.height - size),
    );
    if (snap) {
      x.jump(px);
      y.jump(py);
      tilt.jump(0);
      springX.jump(px);
      springY.jump(py);
      springTilt.jump(0);
    } else {
      x.set(px);
      y.set(py);
      const old = last.current;
      tilt.set(
        old && follow
          ? clamp(
              ((localX - old.x) / Math.max(10, event.timeStamp - old.t)) * 2.4,
              -5,
              5,
            )
          : 0,
      );
    }
    last.current = { t: event.timeStamp, x: localX };
  };

  const enter = (event: PointerEvent, id: string) => {
    if (
      event.pointerType === "touch" ||
      !matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    reposition(event, !moving.current);
    moving.current = true;
    setPointer(id);
  };
  const clearPointer = () => {
    moving.current = false;
    last.current = null;
    tilt.set(0);
    setPointer(null);
  };
  const blur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocused(null);
      setPressed(null);
    }
  };

  const active = items.find(
    (item) => item.id === (pointer ?? focused ?? pressed),
  );
  const fixed = reduce || pointer === null || revealMode === "fixed";
  const positionX = follow ? springX : x;
  const positionY = follow ? springY : y;

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: The stage tracks a decorative photo; links and buttons handle interaction.
    // biome-ignore lint/a11y/noStaticElementInteractions: The stage tracks a decorative photo; links and buttons handle interaction.
    <div
      className={cn(
        "relative grid min-h-64 w-full items-center py-4",
        className,
      )}
      onBlur={blur}
      onPointerCancel={clearPointer}
      onPointerMove={(event) => {
        if (moving.current) {
          reposition(event);
        }
      }}
      ref={root}
    >
      <ul
        className="relative mx-auto flex w-full max-w-2xl flex-col px-4 sm:px-7"
        onPointerLeave={clearPointer}
      >
        {items.map((item) => {
          const Icon = item.href ? ArrowUpRight : ImageIcon;
          const content = (
            <>
              <span className="grid gap-1">
                <span className="font-medium text-foreground text-lg group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                  {item.title}
                </span>
                {item.meta ? (
                  <span className="text-muted-foreground text-xs">
                    {item.meta}
                  </span>
                ) : null}
              </span>
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground"
              />
            </>
          );
          const row = {
            className:
              "focus-ring state-transition group flex min-h-12 w-full items-center justify-between gap-4 rounded-md px-2 py-3 text-left outline-none",
            onFocus: (event: FocusEvent<HTMLElement>) => {
              if (event.currentTarget.matches(":focus-visible")) {
                setFocused(item.id);
              }
            },
            onPointerEnter: (event: PointerEvent<HTMLElement>) =>
              enter(event, item.id),
          };
          return (
            <li
              className="border-border border-b last:border-b-0"
              key={item.id}
            >
              {item.href ? (
                <a {...row} href={item.href}>
                  {content}
                </a>
              ) : (
                <button
                  {...row}
                  aria-pressed={pressed === item.id}
                  onClick={() =>
                    setPressed((value) => (value === item.id ? null : item.id))
                  }
                  type="button"
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.div
          className={cn(
            "absolute top-0 left-0 overflow-hidden rounded-xl border border-border bg-card shadow-lg",
            fixed && "top-1/2 right-5 left-auto -translate-y-1/2",
          )}
          data-hover-image-window=""
          animate={{ opacity: active ? 1 : 0 }}
          initial={false}
          style={{
            height: size,
            skewX: fixed ? 0 : springTilt,
            width: size,
            x: fixed ? 0 : positionX,
            y: fixed ? 0 : positionY,
          }}
          transition={
            reduce ? DURATION_INSTANT : { duration: 0.16, ease: EASE_OUT }
          }
        >
          <AnimatePresence initial={false}>
            {active ? (
              <motion.img
                alt={active.alt}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 size-full object-cover"
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                initial={reduce ? false : { opacity: 0, scale: 1.04 }}
                key={active.id}
                src={active.image}
                transition={
                  reduce ? DURATION_INSTANT : { duration: 0.2, ease: EASE_OUT }
                }
              />
            ) : null}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default HoverImageList;
