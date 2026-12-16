import { type Ref, useId } from "react";
import {
  CORNER,
  LABEL_HEAD,
  LABEL_X,
  outline,
  type Point,
  SEAM_Y,
  STUB,
} from "./peel";

const FULL_STUB = outline(STUB);
const BARCODE = Array.from({ length: 45 }, (_, i) => ({
  width: [1, 2.2, 1.45, 2.7][(i * 13 + Math.floor(i / 3)) % 4],
  x: 47 + i * 2.95,
}));

interface StubArtProps {
  brand: string;
  delta: Point;
  destination: readonly [string, string?, string?];
  flapPath: string;
  loose: boolean;
  message: string;
  opacity: number;
  progress: number;
  removed: boolean;
  stuck: string;
  svgRef: Ref<SVGSVGElement>;
}

export function StubArt({
  brand,
  delta,
  destination,
  flapPath,
  loose,
  message,
  opacity,
  progress,
  removed,
  stuck,
  svgRef,
}: StubArtProps) {
  const uid = useId();
  const ids = {
    curl: `${uid}-curl`,
    fibres: `${uid}-fibres`,
    grain: `${uid}-grain`,
    head: `${uid}-head`,
    light: `${uid}-light`,
    mask: `${uid}-surface`,
    paper: `${uid}-paper`,
    shade: `${uid}-shade`,
    stub: `${uid}-stub`,
    tape: `${uid}-tape`,
  };
  return (
    <svg
      aria-hidden="true"
      className="size-full select-none overflow-visible drop-shadow-xl"
      ref={svgRef}
      viewBox="0 0 400 300"
    >
      <defs>
        <linearGradient id={ids.light} x2=".95" y2="1">
          <stop stopColor="#383838" />
          <stop offset="1" stopColor="#212121" />
        </linearGradient>
        <linearGradient id={ids.shade} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".18" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ids.tape} x2="1" y2="0">
          <stop stopColor="white" stopOpacity=".06" />
          <stop offset=".48" stopColor="white" stopOpacity=".14" />
          <stop offset="1" stopColor="white" stopOpacity=".06" />
        </linearGradient>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={ids.curl}
          x1={CORNER.x + delta.x * 0.5}
          x2={CORNER.x + delta.x}
          y1={CORNER.y + delta.y * 0.5}
          y2={CORNER.y + delta.y}
        >
          <stop stopColor="black" stopOpacity=".25" />
          <stop offset=".21" stopColor="black" stopOpacity=".07" />
          <stop offset=".48" stopColor="white" stopOpacity=".28" />
          <stop offset="1" stopColor="black" stopOpacity=".06" />
        </linearGradient>
        <filter id={ids.grain}>
          <feTurbulence
            baseFrequency=".67 .33"
            numOctaves="3"
            seed="12"
            stitchTiles="stitch"
            type="fractalNoise"
          />
        </filter>
        <pattern
          height="7"
          id={ids.fibres}
          patternUnits="userSpaceOnUse"
          width="13"
        >
          <path
            d="M1 0v7m4-7v7m7-7v7"
            stroke="white"
            strokeOpacity=".03"
            strokeWidth=".42"
          />
          <path
            d="M3 0v7m7-7v7"
            stroke="black"
            strokeOpacity=".1"
            strokeWidth=".32"
          />
        </pattern>
        <pattern
          height="4"
          id={ids.paper}
          patternUnits="userSpaceOnUse"
          width="3"
        >
          <path
            d="M1 0v4"
            stroke="black"
            strokeOpacity=".04"
            strokeWidth=".48"
          />
        </pattern>
        <clipPath id={ids.mask}>
          <rect height="300" rx="4" width="400" />
        </clipPath>
        <clipPath id={ids.head}>
          <path d={LABEL_HEAD} />
        </clipPath>
        <clipPath id={ids.stub}>
          <path d={stuck || FULL_STUB} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ids.mask})`}>
        <rect fill={`url(#${ids.light})`} height="300" width="400" />
        <rect fill={`url(#${ids.shade})`} height="30" width="400" />
        <rect fill={`url(#${ids.fibres})`} height="300" width="400" />
        <rect
          filter={`url(#${ids.grain})`}
          height="300"
          opacity=".11"
          width="400"
        />
        <path
          d="M12 0v300M388 0v300"
          stroke="black"
          strokeOpacity=".65"
          strokeWidth="1.8"
        />
        <path
          d="M14 0v300M389 0v300M0 29h400"
          stroke="white"
          strokeOpacity=".1"
          strokeWidth=".5"
        />
        <g
          transform="translate(382 109) rotate(12)"
          fill="white"
          stroke="white"
        >
          <circle fill="#161616" r="30" strokeWidth="1.8" />
          <rect
            fill="none"
            height="23"
            rx="3"
            strokeWidth="2"
            width="24"
            x="-12"
            y="-11"
          />
          <path d="M-11-5h22M-4 0v7m8-7v7" strokeWidth="2" />
        </g>
        <g transform="translate(242 218) rotate(4)" fill="white" opacity=".68">
          <rect
            fill="none"
            height="38"
            rx="2"
            stroke="white"
            strokeDasharray="9 1 4 1.5"
            strokeOpacity=".58"
            width="132"
          />
          <path d="M9 29l8-16 8 16z" opacity=".78" />
          <text fontSize="9" fontWeight="750" letterSpacing=".25" x="31" y="16">
            HANDLE WITH CARE
          </text>
          <text fontSize="5" fontWeight="600" letterSpacing=".46" x="31" y="28">
            SMOOTHUI STUDIO · AIR PARCEL
          </text>
        </g>
        <text
          data-stub-note=""
          fill="white"
          fontFamily="'Chalkboard SE', 'Comic Sans MS', cursive"
          fontSize="16"
          opacity={removed || loose || progress > 0.1 ? ".66" : "0"}
          transform="rotate(-1 48 235)"
          x="48"
          y="237"
        >
          {message}
        </text>
        <g clipPath={`url(#${ids.head})`}>
          <path d={LABEL_HEAD} fill="white" />
          <rect
            fill={`url(#${ids.paper})`}
            height="170"
            width="152"
            x={LABEL_X}
            y="45"
          />
          <rect
            filter={`url(#${ids.grain})`}
            height="164"
            opacity=".075"
            width="152"
            x={LABEL_X}
            y="46"
          />
          <g fill="#171717">
            <text
              fontSize="13"
              fontWeight="750"
              letterSpacing="-0.6"
              x="47"
              y="66"
            >
              {brand}
            </text>
            <text
              fontSize="6"
              fontWeight="650"
              letterSpacing=".65"
              textAnchor="end"
              x="181"
              y="64"
            >
              STUDIO FREIGHT
            </text>
            <path d="M47 73h134v1.5H47zM47 134h134v1.5H47zM47 156h134v1.5H47z" />
            <text fontSize="6.8" opacity=".85" x="47" y="86">
              SHIP TO
            </text>
            <text fontSize="10" fontWeight="650" x="47" y="100">
              <tspan x="47">{destination[0]}</tspan>
              <tspan dy="12" x="47">
                {destination[1]}
              </tspan>
              <tspan dy="12" x="47">
                {destination[2]}
              </tspan>
            </text>
            <text fontSize="6.8" opacity=".85" x="47" y="149">
              SERVICE
            </text>
            <text
              fontSize="9"
              fontWeight="650"
              textAnchor="end"
              x="181"
              y="149"
            >
              AIR MAIL
            </text>
          </g>
        </g>
        {stuck.length > 0 && (
          <g clipPath={`url(#${ids.stub})`}>
            <path d={FULL_STUB} fill="white" />
            <rect
              fill={`url(#${ids.paper})`}
              height="80"
              width="152"
              x={LABEL_X}
              y={SEAM_Y - 2}
            />
            <rect
              filter={`url(#${ids.grain})`}
              height="80"
              opacity=".075"
              width="152"
              x={LABEL_X}
              y={SEAM_Y - 2}
            />
            <text fill="black" fontSize="6.9" opacity=".8" x="47" y="213">
              TRACKING
            </text>
            {BARCODE.map(({ x, width }) => (
              <rect
                fill="black"
                height={x > 145 ? 37 : 39}
                key={x}
                width={width}
                x={x}
                y="219"
              />
            ))}
            <path d="M108 258h32v7h-32z" fill="black" />
            {progress === 0 && (
              <path
                d="M190 241v28l-5 3h-11z"
                fill="#ededed"
                stroke="black"
                strokeOpacity=".16"
                strokeWidth=".4"
              />
            )}
          </g>
        )}
        {!(removed || loose) && (
          <path
            d="M39 197h150"
            stroke="black"
            strokeDasharray="1.4 1.4"
            strokeOpacity=".33"
            strokeWidth=".45"
          />
        )}
        <path
          d="M172 0h54l2 72-3 1-3-1.6-2 1.5-3-1.1-3 1.2-3-1.4-3 1-3-1.5-3 1.2-3-1-3 1.4-3-1.4-3 1.1-3-1.2-3 1-3-1.2-3 1-3-1.3-3 1z"
          fill={`url(#${ids.tape})`}
          stroke="white"
          strokeOpacity=".1"
          strokeWidth=".45"
        />
      </g>
      {flapPath.length > 0 && (
        <g data-stub-flap="" opacity={opacity}>
          <path
            d={flapPath}
            fill="black"
            opacity=".32"
            transform="translate(2 3)"
            style={{ filter: "blur(2px)" }}
          />
          <path
            d={flapPath}
            fill="white"
            stroke="#dedede"
            strokeWidth=".42"
            strokeLinejoin="round"
          />
          <path d={flapPath} fill={`url(#${ids.curl})`} />
        </g>
      )}
    </svg>
  );
}
