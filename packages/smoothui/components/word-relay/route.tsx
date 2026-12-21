"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

interface RouteGeometry {
  d: string;
  endX: number;
  endY: number;
  jointX: number;
  startX: number;
  startY: number;
  top: number;
}

export function RelayRoute({
  source,
  destination,
  layout,
  reduced,
  run,
}: {
  source: RefObject<HTMLSpanElement | null>;
  destination: RefObject<HTMLSpanElement | null>;
  layout: RefObject<HTMLElement | null>;
  reduced: boolean;
  run: boolean;
}) {
  const [route, setRoute] = useState<RouteGeometry | null>(null);
  useEffect(() => {
    const host = layout.current;
    const from = source.current;
    const to = destination.current;
    if (!(host && from && to)) {
      return;
    }
    const update = () => {
      const box = host.getBoundingClientRect();
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      if (!(a.width && b.width)) {
        return;
      }
      const startX = a.left - box.left + a.width / 2;
      const startY = a.top - box.top - 9;
      const top = Math.max(4, startY - a.height * 0.37);
      const endX = b.right - box.left + Math.min(12, b.height * 0.18);
      const endY = b.top - box.top + b.height * 0.63;
      const right = Math.max(
        endX + b.height * 0.57,
        box.width - 6,
        startX + 28,
      );
      const bend = Math.max(
        6,
        Math.min(16, (startY - top) / 2, (right - endX) / 2),
      );
      const d = [
        `M ${startX} ${startY} V ${top + bend}`,
        `Q ${startX} ${top} ${startX + bend} ${top} H ${right - bend}`,
        `Q ${right} ${top} ${right} ${top + bend} V ${endY - bend}`,
        `Q ${right} ${endY} ${right - bend} ${endY} H ${endX}`,
      ].join(" ");
      setRoute((previous) =>
        previous?.d === d
          ? previous
          : {
              d,
              endX,
              endY,
              jointX: startX + (right - startX) * 0.76,
              startX,
              startY,
              top,
            },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    observer.observe(from);
    observer.observe(to);
    return () => observer.disconnect();
  }, [destination, layout, source]);

  const graphic = useRef<SVGSVGElement>(null);
  const progress = useRef(0);

  useEffect(() => {
    const svg = graphic.current;
    const path = svg?.querySelector("path");
    if (!(svg && path) || reduced || !route) {
      return;
    }
    const beads = svg.querySelectorAll("[data-relay-bead]");
    const length = path.getTotalLength();
    const paint = (value: number) => {
      progress.current = value;
      for (const [i, bead] of beads.entries()) {
        const sample = (value + 0.07 + 0.25 * i) % 1;
        const point = path.getPointAtLength(length * sample);
        bead.setAttribute("cx", String(point.x));
        bead.setAttribute("cy", String(point.y));
        bead.setAttribute(
          "opacity",
          String(Math.min(1, sample * 25, (1 - sample) * 25)),
        );
      }
    };
    const offset = progress.current;
    paint(offset);
    if (!run) {
      return;
    }
    const initial = performance.now();
    let frame = 0;
    const update = (now: number) => {
      const elapsed = Math.min(1, (now - initial) / 660);
      paint(offset + elapsed);
      if (elapsed < 1) {
        frame = requestAnimationFrame(update);
      }
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [run, route, reduced]);

  if (!route) {
    return null;
  }

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible text-brand"
      fill="none"
      ref={graphic}
    >
      <path
        d={route.d}
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
      <circle
        cx={route.startX}
        cy={route.startY}
        fill="currentColor"
        r="2.75"
      />
      <circle
        className="fill-background"
        cx={route.endX}
        cy={route.endY}
        r="3"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        className="fill-background"
        cx={route.jointX}
        cy={route.top}
        r="4.3"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {reduced
        ? null
        : ["a", "b", "c", "d"].map((id) => (
            <circle
              className="fill-brand stroke-background"
              data-relay-bead=""
              key={id}
              opacity={0}
              r="5.1"
              strokeWidth="1.3"
            />
          ))}
    </svg>
  );
}
