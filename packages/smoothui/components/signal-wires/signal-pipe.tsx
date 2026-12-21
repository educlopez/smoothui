"use client";

import { useLayoutEffect, useRef, useState } from "react";

interface Sample {
  x: number;
  y: number;
}

const SAMPLES = 96;
const STEPS = 19;
const WIDTH = 0.225;
const indices = Array.from({ length: STEPS }, (_, i) => i);

function at(points: readonly Sample[], coordinate: number) {
  const idx = Math.max(
    0,
    Math.min(points.length - 1, coordinate * (points.length - 1)),
  );
  const start = points[Math.floor(idx)];
  const end = points[Math.ceil(idx)];
  const fraction = idx % 1;
  return {
    x: start.x + (end.x - start.x) * fraction,
    y: start.y + (end.y - start.y) * fraction,
  };
}

/** Sample the real Bézier by arc length. The head and tail use the same path,
 * so the glow cannot shortcut around a bend or detach from a moving plug. */
export function SignalPipe({
  d,
  pulse,
  circuit,
}: {
  d: string;
  pulse?: number;
  circuit: string;
}) {
  const track = useRef<SVGPathElement>(null);
  const [points, setPoints] = useState<Sample[]>([]);
  useLayoutEffect(() => {
    const path = track.current;
    if (!(path && d)) {
      return;
    }
    const length = path.getTotalLength();
    setPoints(
      Array.from({ length: SAMPLES }, (_, i) =>
        path.getPointAtLength((length * i) / (SAMPLES - 1)),
      ),
    );
  }, [d]);
  const head =
    pulse !== undefined && points.length > 1 ? at(points, pulse) : undefined;
  return (
    <g data-signal-cable={circuit}>
      <path
        d={d}
        fill="none"
        stroke="var(--wire-pipe)"
        strokeWidth="5.6"
        opacity=".58"
        className="blur-[3px]"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--wire-pipe)"
        strokeWidth="2.7"
        opacity=".6"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--wire-core)"
        strokeWidth="1.25"
        ref={track}
        vectorEffect="non-scaling-stroke"
      />
      {head && pulse !== undefined ? (
        <g data-signal-pulse="">
          {indices.map((i) => {
            const start = pulse - ((i + 1.18) * WIDTH) / STEPS;
            const end = pulse - (i * WIDTH) / STEPS;
            if (end < 0 || start > 1) {
              return null;
            }
            const a = at(points, start);
            const b = at(points, end);
            const strength = (1 - i / STEPS) ** 2.4;
            const segment = `M${a.x} ${a.y} L${b.x} ${b.y}`;
            return (
              <g key={i}>
                <path
                  d={segment}
                  fill="none"
                  stroke="var(--color-brand)"
                  strokeWidth={3 + strength * 5}
                  opacity={strength * 0.49}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className="blur-[2.4px]"
                />
                <path
                  d={segment}
                  fill="none"
                  stroke="var(--color-brand)"
                  strokeWidth={1.4 + strength * 1.6}
                  opacity={strength * 0.96}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
          <circle
            cx={head.x}
            cy={head.y}
            r="2.7"
            fill="var(--color-brand)"
            className="blur-[1.4px]"
          />
          <circle cx={head.x} cy={head.y} r="1" fill="var(--wire-core)" />
        </g>
      ) : null}
    </g>
  );
}
