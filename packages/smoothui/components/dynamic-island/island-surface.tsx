"use client";

import { cn } from "@repo/smoothui-utils";
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  type Transition,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type Palette, type Press, PressGlow } from "./press-glow";

const SHAPE: Transition = {
  bounce: 0.22,
  type: "spring",
  visualDuration: 0.45,
};
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const BLUR_IN = {
  animate: { filter: "blur(0px)", opacity: 1, scale: 1, y: 0 },
  exit: {
    filter: "blur(8px)",
    opacity: 0,
    scale: 0.94,
    transition: { duration: 0.16, ease: EASE_OUT },
  },
  initial: { filter: "blur(8px)", opacity: 0, scale: 0.9, y: 2 },
  transition: { delay: 0.06, duration: 0.32, ease: EASE_OUT },
} as const;

function IslandView({
  children,
  reduce,
  ref,
}: {
  children: ReactNode;
  reduce: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  const present = useIsPresent();
  return (
    <motion.div
      aria-hidden={!present}
      className="min-w-0"
      inert={!present}
      ref={ref}
      {...(reduce
        ? { exit: { opacity: 0, transition: { duration: 0 } }, initial: false }
        : BLUR_IN)}
    >
      {children}
    </motion.div>
  );
}

export function IslandSurface({
  children,
  className,
  contentKey,
  footer,
  glow,
  ...props
}: Omit<HTMLMotionProps<"div">, "children"> & {
  children?: ReactNode;
  contentKey: string;
  footer?: ReactNode;
  glow?: { palette: Palette; press: Press | null };
}) {
  const reduce = Boolean(useReducedMotion());
  const measureRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ height: number; width: number }>();

  useLayoutEffect(() => {
    const content = measureRef.current;
    if (!content) {
      return;
    }
    const measure = () => {
      const { offsetHeight, offsetWidth } = content;
      if (offsetHeight && offsetWidth) {
        const height = offsetHeight + 2;
        const width = offsetWidth + 2;
        setSize((previous) =>
          previous?.height === height && previous.width === width
            ? previous
            : { height, width }
        );
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      animate={size}
      className={cn(
        "overlay-surface relative isolate flex w-fit max-w-full flex-col justify-end overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground",
        className
      )}
      initial={false}
      transition={reduce ? { duration: 0 } : SHAPE}
      {...props}
    >
      <div
        className="relative left-1/2 w-max max-w-[min(calc(100vw-2rem),var(--island-width,100vw))] shrink-0 -translate-x-1/2 p-1"
        ref={measureRef}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {children === null || children === undefined ? null : (
            <IslandView key={contentKey} reduce={reduce}>
              {children}
            </IslandView>
          )}
        </AnimatePresence>
        {footer}
      </div>
      {glow?.press && !reduce ? (
        <PressGlow palette={glow.palette} press={glow.press} />
      ) : null}
    </motion.div>
  );
}
