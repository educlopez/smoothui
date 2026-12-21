"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef } from "react";
export type BokehFlightProps = ComponentPropsWithRef<"div"> & {
  images: readonly string[];
  paused?: boolean;
  speed?: number;
  interactive?: boolean;
  focus?: number;
};
function run(el: HTMLDivElement) {
  const frames = Array.from(el.querySelectorAll<HTMLElement>("[data-flight]"));
  let frame = 0,
    last = 0,
    time = 0,
    stopped = true,
    visible = false,
    speed = 1,
    interactive = true,
    focus = 1,
    x = 0,
    y = 0,
    px = 0,
    py = 0;
  function draw() {
    const w = el.clientWidth,
      h = el.clientHeight;
    const r = Math.min(w, h);
    for (const [i, image] of frames.entries()) {
      const z = (i * 0.618_034 + time * 0.056) % 1;
      const a = i * 1.793 + time * 0.047 + z * 0.44;
      const d = 0.29 + 0.41 * z * z;
      const dx = (Math.cos(a) * d + x * z * 0.27) * w;
      const dy = (Math.sin(a) * d + y * z * 0.27) * h;
      const size = ((0.055 + 0.235 * z * z) * r) / 100;
      const fade = Math.max(0, Math.min(1, z * 5, (1 - z) * 9));
      image.style.opacity = String(fade);
      image.style.filter = `blur(${Math.min(4, Math.abs(z - 0.63 * focus) ** 2 * 10)}px)`;
      image.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${size})`;
    }
  }
  function tick(now: number) {
    time += Math.min(0.04, (now - last) / 1000) * speed;
    last = now;
    x += (px - x) * 0.065;
    y += (py - y) * 0.065;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = performance.now();
    draw();
    if (visible && !stopped) {
      frame = requestAnimationFrame(tick);
    }
  }
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  });
  view.observe(el);
  const resize = new ResizeObserver(draw);
  resize.observe(el);
  function move(e: PointerEvent) {
    if (
      !interactive ||
      stopped ||
      !matchMedia("(hover:hover) and (pointer:fine)").matches
    ) {
      return;
    }
    const b = el.getBoundingClientRect();
    px = (e.clientX - b.left) / b.width - 0.5;
    py = (e.clientY - b.top) / b.height - 0.5;
  }
  function leave() {
    px = 0;
    py = 0;
  }
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerleave", leave);
  return {
    dispose() {
      cancelAnimationFrame(frame);
      view.disconnect();
      resize.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    },
    sync(pause: boolean, rate: number, enabled: boolean, plane: number) {
      stopped = pause;
      speed = Math.max(0, rate);
      interactive = enabled;
      focus = plane;
      if (!enabled) {
        leave();
      }
      resume();
    },
  };
}
export default function BokehFlight({
  images,
  paused = false,
  speed = 1,
  focus = 1,
  interactive = true,
  className,
  children,
  ...props
}: BokehFlightProps) {
  const reduced = useReducedMotion(),
    root = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof run>>(undefined);
  useEffect(() => {
    if (!(root.current && images.length)) {
      return;
    }
    const sim = run(root.current);
    engine.current = sim;
    return () => {
      sim.dispose();
      engine.current = undefined;
    };
  }, [images.length]);
  useEffect(() => {
    if (images.length) {
      engine.current?.sync(
        Boolean(reduced) || paused,
        speed,
        interactive,
        focus,
      );
    }
  }, [focus, images.length, interactive, paused, reduced, speed]);
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden bg-card", className)}
    >
      <div ref={root} aria-hidden="true" className="absolute inset-0 -z-10">
        {images.map((src) => (
          <span
            key={src}
            data-flight=""
            className="absolute top-1/2 left-1/2 -mt-9 -ml-[50px] h-[72px] w-[100px] overflow-hidden rounded-sm opacity-0"
          >
            <svg aria-hidden="true" className="size-full">
              <image
                href={src}
                width="100%"
                height="100%"
                preserveAspectRatio="xMidYMid slice"
              />
            </svg>
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
