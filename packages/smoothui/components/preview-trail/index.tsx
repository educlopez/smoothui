"use client";
import { cn } from "@repo/smoothui-utils";
import { type ComponentPropsWithRef, useEffect, useRef } from "react";

import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
export type PreviewTrailProps = Omit<ComponentPropsWithRef<"a">, "children"> & {
  children: string;
  href: string;
  detail?: string;
  /** Window artwork. The first image is at the front. */
  previews: readonly string[];
};
export default function PreviewTrail({
  children,
  href,
  detail,
  previews,
  className,
  onPointerEnter,
  onFocus,
  onBlur,
  onPointerLeave,
  onPointerMove,
  ...props
}: PreviewTrailProps) {
  const reduced = useHydrationSafeReducedMotion();
  const stage = useRef<HTMLSpanElement>(null);
  const trail = useRef({
    frame: 0,
    resume: undefined as (() => void) | undefined,
    visible: false,
    x: 0,
    y: 0,
  });
  useEffect(() => {
    const state = trail.current;
    const root = stage.current;
    if (reduced) {
      state.resume = undefined;
    }
    return () => {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      state.resume = undefined;
      state.visible = false;
      if (root) {
        root.style.opacity = "0";
      }
    };
  }, [reduced]);
  function point(anchor: HTMLAnchorElement, x?: number, y?: number) {
    const box = anchor.getBoundingClientRect(),
      state = trail.current;
    const narrow = (anchor.parentElement?.clientWidth ?? 0) < 510;
    state.x = narrow
      ? box.width / 2 - 70
      : Math.min(-145, (x ?? box.left) - box.left - 170);
    state.y = narrow ? -108 : (y ?? box.top + box.height / 2) - box.top - 48;
  }
  function follow(show: boolean) {
    const state = trail.current,
      root = stage.current;
    // Touch also emits pointerleave, even when no hover trail was shown.
    if (!root || state.visible === show) {
      return;
    }
    cancelAnimationFrame(state.frame);
    state.visible = show;
    const nodes = Array.from(root.children) as HTMLElement[];
    if (reduced) {
      root.style.opacity = show ? "1" : "0";
      nodes[0].style.opacity = "1";
      nodes[0].style.transform = `translate(${state.x}px,${state.y}px)`;
      return;
    }
    root.style.opacity = "1";
    const start = performance.now();
    const points = nodes.map(() => ({ x: state.x, y: state.y }));
    function draw(now: number) {
      const age = now - start;
      let moving = false;
      let target = state;
      for (const pt of points) {
        pt.x += (target.x - pt.x) * 0.64;
        pt.y += (target.y - pt.y) * 0.64;
        moving ||= Math.abs(pt.x - state.x) + Math.abs(pt.y - state.y) > 0.25;
        target = { ...state, x: pt.x, y: pt.y };
      }
      for (const [i, node] of nodes.entries()) {
        const a = Math.max(0, Math.min(1, (age - i * 11) / 310));
        const t = show ? 1 - (1 - a) ** 3 : a * a;
        const arc = ((1 - t) * Math.PI) / 2;
        const x = points[i].x - (show ? 1 - t : t) * 167;
        const y = points[i].y + (show ? -Math.sin(arc) * 130 : t * 160);
        node.style.transform = `translate3d(${x - i * 0.35}px,${y + i * 0.35}px,0)`;
        node.style.opacity = String(show ? Math.min(1, a * 8) : 1 - a);
      }
      if (age < 530 || moving) {
        state.frame = requestAnimationFrame(draw);
      } else {
        state.frame = 0;
      }
    }
    state.resume = () => {
      if (!state.frame) {
        state.frame = requestAnimationFrame(draw);
      }
    };
    state.frame = requestAnimationFrame(draw);
  }
  return (
    <a
      {...props}
      href={href}
      className={cn(
        "focus-ring state-transition relative inline-flex items-baseline gap-2 rounded-lg px-2 py-1 text-foreground outline-none hover:bg-muted",
        className,
      )}
      onFocus={(e) => {
        onFocus?.(e);
        if (e.currentTarget.matches(":focus-visible")) {
          point(e.currentTarget);
          follow(true);
        }
      }}
      onBlur={(e) => {
        onBlur?.(e);
        follow(false);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        follow(false);
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (trail.current.visible) {
          point(e.currentTarget, e.clientX, e.clientY);
          trail.current.resume?.();
        }
      }}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
          point(e.currentTarget, e.clientX, e.clientY);
          follow(true);
        }
      }}
    >
      {previews?.length ? (
        <span
          aria-hidden="true"
          ref={stage}
          className="pointer-events-none absolute top-0 left-0 z-30"
        >
          {Array.from({ length: reduced ? 1 : 14 }, (_, i) => 14 - i).map(
            (layer, i) => (
              <span
                key={layer}
                style={{ zIndex: layer }}
                className="absolute top-0 left-0 w-36 overflow-hidden rounded-lg border border-input bg-card opacity-0 shadow-sm"
              >
                <span className="flex h-4 items-center gap-1 px-1.5">
                  <span className="size-1 rounded-full bg-destructive" />
                  <span className="size-1 rounded-full bg-warning" />
                  <span className="size-1 rounded-full bg-success" />
                  <span className="flex-1 truncate text-center text-[8px] text-muted-foreground">
                    {children}
                  </span>
                </span>
                <img
                  alt=""
                  src={previews[i % previews.length]}
                  draggable={false}
                  className="h-20 w-full object-cover"
                />
              </span>
            ),
          )}
        </span>
      ) : null}
      <span>{children}</span>
      {detail ? <span className="text-muted-foreground">{detail}</span> : null}
    </a>
  );
}
