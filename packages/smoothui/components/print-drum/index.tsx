"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT } from "../../lib/animation";
import type { mountDrum } from "./drum-renderer";
export interface PrintDrumItem {
  alt: string;
  id: string;
  src: string;
}
export interface PrintDrumProps {
  className?: string;
  items: readonly PrintDrumItem[];
}

export default function PrintDrum({ className, items }: PrintDrumProps) {
  const angle = useMotionValue(0);
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountDrum>>(undefined);
  const [shown, setShown] = useState(false);
  useMotionValueEvent(angle, "change", (degrees) =>
    scene.current?.angle(degrees),
  );
  useEffect(() => {
    const host = stage.current;
    const element = canvas.current;
    if (!(host && element && items.length)) {
      return;
    }
    let live = true;
    setShown(false);
    import("./drum-renderer")
      .then(({ mountDrum: mount }) => {
        if (live) {
          scene.current = mount(element, host, items, setShown);
          scene.current.angle(angle.get());
        }
      })
      .catch(() => {
        if (live) {
          setShown(false);
        }
      });
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [angle, items]);

  const reduced = useReducedMotion();
  const release = useRef<ReturnType<typeof animate>>(undefined);
  const drag = useRef<{
    id: number;
    x: number;
    angle: number;
    origin: number;
    speed: number;
    last: number;
  }>(undefined);
  const step = 360 / Math.max(1, items.length);
  function settle(next: number) {
    release.current?.stop();
    if (reduced) {
      angle.set(next);
    } else {
      release.current = animate(angle, next, { duration: 0.4, ease: EASE_OUT });
    }
  }
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: the labelled gallery itself is the drag and arrow-key rotation surface.
    <section
      aria-label="Photographic drum"
      className={cn(
        "focus-ring relative grid min-h-72 w-full cursor-grab touch-pan-y place-items-center overflow-hidden outline-none [perspective:980px] active:cursor-grabbing",
        className,
      )}
      data-print-drum=""
      data-drum-renderer={shown ? "webgl" : "flat-fallback"}
      ref={stage}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          settle(
            Math.round(angle.get() / step) * step +
              (e.key === "ArrowLeft" ? step : -step),
          );
        }
      }}
      onLostPointerCapture={(e) => {
        if (drag.current?.id === e.pointerId) {
          drag.current = undefined;
        }
      }}
      onPointerCancel={() => {
        if (drag.current) {
          settle(drag.current.origin);
        }
        drag.current = undefined;
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) {
          return;
        }
        release.current?.stop();
        const a = angle.get();
        drag.current = {
          angle: a,
          id: e.pointerId,
          last: e.timeStamp,
          origin: a,
          speed: 0,
          x: e.clientX,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) {
          return;
        }
        const next = d.origin + (e.clientX - d.x) * 0.46;
        d.speed = (next - d.angle) / Math.max(14, e.timeStamp - d.last);
        d.angle = next;
        d.last = e.timeStamp;
        angle.set(next);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) {
          return;
        }
        const coast =
          reduced || e.timeStamp - d.last > 95
            ? 0
            : Math.min(54, Math.max(-54, d.speed * 100));
        drag.current = undefined;
        settle(angle.get() + coast);
      }}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the view exposes its native scroll or rotation to keyboard users.
      tabIndex={0}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        hidden={!shown}
      >
        <canvas className="block size-full" ref={canvas} />
      </div>
      <div
        className={cn(
          "relative size-0 scale-[.72] [transform-style:preserve-3d] [transform:rotateX(22deg)] sm:scale-100",
          shown && "opacity-0",
        )}
      >
        <motion.div
          className="relative size-0 [transform-style:preserve-3d]"
          style={{ rotateY: angle }}
        >
          {items.map((item, i) => (
            <div
              className="pointer-events-none absolute top-0 left-0 grid h-[136px] w-[100px] -translate-x-1/2 -translate-y-1/2 place-items-center bg-card shadow-sm"
              key={item.id}
              style={{
                transform: `rotateY(${i * step}deg) translateZ(${Math.max(110, items.length * 16)}px)`,
              }}
            >
              <img
                alt={item.alt}
                className="size-full select-none object-cover"
                draggable={false}
                src={item.src}
              />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
