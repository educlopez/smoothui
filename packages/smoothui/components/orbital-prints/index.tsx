"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type OrbitalPrintsProps = ComponentPropsWithRef<"div"> & {
  images: readonly { src: string; alt: string }[];
};
const coords = Array.from({ length: 42 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 42;
  return {
    pitch: ((Math.asin(y) * 180) / Math.PI).toFixed(3),
    yaw: (i * 137.508).toFixed(3),
  };
});
export default function OrbitalPrints({
  images,
  className,
  ...props
}: OrbitalPrintsProps) {
  const reduced = useReducedMotion(),
    [yaw, set] = useState(0),
    drag = useRef<{ pointerId: number; x: number; yaw: number } | null>(null),
    moved = useRef(false);
  if (!images.length) {
    return null;
  }
  return (
    <div
      {...props}
      className={cn("@container w-full max-w-sm overflow-clip", className)}
    >
      <button
        className="focus-ring relative block aspect-square w-full cursor-grab touch-none rounded-full outline-none focus-visible:ring-inset active:cursor-grabbing"
        type="button"
        aria-label="Rotate image sphere"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) {
            return;
          }
          moved.current = false;
          drag.current = { pointerId: e.pointerId, x: e.clientX, yaw };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (
            start?.pointerId === e.pointerId &&
            e.currentTarget.hasPointerCapture(e.pointerId)
          ) {
            moved.current = true;
            set(start.yaw + e.clientX - start.x);
          }
        }}
        onPointerCancel={(e) => {
          const start = drag.current;
          if (start?.pointerId === e.pointerId) {
            set(start.yaw);
            drag.current = null;
          }
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.pointerId === e.pointerId) {
            drag.current = null;
          }
        }}
        onClick={(e) => {
          if (!(e.detail && moved.current)) {
            set((v) => v + 45);
          }
        }}
      >
        <motion.span
          className="transform-3d absolute inset-0"
          animate={{ "--orbit-yaw": `${yaw}deg` }}
          initial={false}
          transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
        >
          {coords.map(({ yaw: angle, pitch }, i) => (
            <span
              key={angle}
              className="backface-hidden absolute inset-0"
              style={{
                // Keep the entire projection on one HTML plane. WebKit
                // flattens nested SVG layers when their parent turns edge-on.
                transform: `rotateX(-12deg) rotateY(calc(var(--orbit-yaw, 0deg) + ${angle}deg)) rotateX(${pitch}deg) translateZ(42cqi)`,
              }}
            >
              <svg
                aria-hidden="true"
                className="absolute top-[42%] left-[40%] h-[16%] w-1/5 overflow-hidden rounded-lg"
              >
                <image
                  href={images[i % images.length].src}
                  width="100%"
                  height="100%"
                  preserveAspectRatio="xMidYMid slice"
                />
              </svg>
            </span>
          ))}
        </motion.span>
      </button>
      <ul className="sr-only">
        {images.map((photo) => (
          <li key={photo.src}>{photo.alt}</li>
        ))}
      </ul>
    </div>
  );
}
