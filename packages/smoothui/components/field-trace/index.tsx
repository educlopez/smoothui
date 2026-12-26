"use client";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION, DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface FieldTraceProps {
  children: ReactNode;
  className?: string;
  /** Identifiers corresponding to data-trace-target on invalid fields. */
  targets: readonly string[];
}

interface Route {
  id: string;
  path: string;
  x: number;
  y: number;
}

export default function FieldTrace({
  children,
  className,
  targets,
}: FieldTraceProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const reduced = useReducedMotion();
  useEffect(() => {
    const host = panel.current;
    const origin = host?.querySelector("[data-trace-origin]");
    if (!(host && origin)) {
      return;
    }
    const fields = [...host.querySelectorAll("[data-trace-target]")];
    const measure = () => {
      const area = host.getBoundingClientRect(),
        a = origin.getBoundingClientRect();
      setRoutes(
        fields.flatMap((field, index) => {
          const id = field.getAttribute("data-trace-target");
          if (!(id && targets.includes(id))) {
            return [];
          }
          const b = field.getBoundingClientRect();
          const direction = index % 2 ? 1 : -1;
          const sx = (direction > 0 ? a.right : a.left) - area.left;
          const ex = (direction > 0 ? b.right : b.left) - area.left;
          const sy = a.y + a.height / 2 - area.top;
          const ey = b.y + b.height / 2 - area.top;
          const bend = Math.min(37, 17 + Math.abs(ey - sy) * 0.18) * direction;
          return [
            {
              id,
              path: `M${sx},${sy} C${sx + bend},${sy} ${ex + bend},${ey} ${ex},${ey}`,
              x: ex,
              y: ey,
            },
          ];
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    for (const element of [host, origin, ...fields]) {
      observer.observe(element);
    }
    measure();
    return () => observer.disconnect();
  }, [targets]);

  const transition = reduced
    ? DURATION_INSTANT
    : { duration: DURATION.complex, ease: EASE_OUT };
  return (
    <div className={cn("relative isolate px-6", className)} ref={panel}>
      {children}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible text-destructive"
        data-trace-routes=""
      >
        <AnimatePresence initial={false}>
          {routes.map(({ id, path, x, y }) => (
            <motion.g
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              initial={false}
              key={id}
              transition={transition}
            >
              <motion.path
                animate={{ pathLength: 1 }}
                exit={reduced ? undefined : { pathLength: 0 }}
                d={path}
                fill="none"
                initial={reduced ? false : { pathLength: 0 }}
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.25"
                transition={transition}
              />
              <motion.circle
                animate={{ opacity: 1 }}
                cx={x}
                cy={y}
                fill="currentColor"
                initial={reduced ? false : { opacity: 0 }}
                r={2}
                exit={{ opacity: 0 }}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : { delay: DURATION.default, duration: DURATION.fast }
                }
              />
            </motion.g>
          ))}
        </AnimatePresence>
      </svg>
    </div>
  );
}
