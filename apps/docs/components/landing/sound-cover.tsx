import type { DocsSoundCollection } from "@docs/lib/foley-sounds";
import { useId } from "react";

const pigments: Record<DocsSoundCollection, readonly [string, string]> = {
  arcade: ["var(--color-info)", "var(--color-brand)"],
  classic: ["var(--color-warning)", "var(--color-brand)"],
  foley: ["var(--color-destructive)", "var(--color-brand)"],
  glass: ["var(--color-info)", "var(--color-success)"],
  studio: ["var(--color-brand)", "var(--color-warning)"],
};

export function Cover({ bank }: { bank: DocsSoundCollection }) {
  const id = useId();
  const [ink, rim] = pigments[bank];
  const material = `url(#${id}-material)`;
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 180 130"
    >
      <defs>
        <radialGradient id={`${id}-back`} cx=".65" cy=".35" r=".78">
          <stop stopColor={ink} />
          <stop offset="1" stopColor="var(--color-smooth-1000)" />
        </radialGradient>
        <linearGradient id={`${id}-material`} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="var(--color-white, white)" />
          <stop offset=".48" stopColor={rim} />
          <stop offset="1" stopColor={ink} />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset=".44" stopColor="black" stopOpacity="0" />
          <stop offset="1" stopColor="black" stopOpacity=".84" />
        </linearGradient>
        <filter id={`${id}-grain`}>
          <feTurbulence
            baseFrequency=".7"
            numOctaves="3"
            seed="12"
            stitchTiles="stitch"
            type="fractalNoise"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect fill={`url(#${id}-back)`} height="130" width="180" />
      {bank === "foley" && (
        <g transform="translate(103 51) rotate(-23)">
          <path
            d="M-58 13Q-31-65-5 5T58-5V28Q31 76 5 31T-58 43Z"
            fill={material}
          />
          <path
            d="M-56 13Q-31-65-5 5T58-5"
            fill="none"
            stroke="white"
            strokeOpacity=".7"
            strokeWidth="2"
          />
        </g>
      )}
      {bank === "studio" && (
        <g transform="translate(105 50) rotate(-26)">
          <ellipse cx="0" cy="12" fill="black" opacity=".35" rx="53" ry="36" />
          <ellipse fill={material} rx="56" ry="38" />
          <ellipse
            fill="none"
            rx="48"
            ry="30"
            stroke="white"
            strokeOpacity=".55"
          />
          <ellipse
            fill="none"
            rx="24"
            ry="15"
            stroke="white"
            strokeOpacity=".45"
          />
          <circle fill={ink} r="5" />
        </g>
      )}
      {bank === "glass" && (
        <g transform="translate(94 55) rotate(-29)">
          <path
            d="M-36 35L-17-35 42-24 34 31Z"
            fill={material}
            fillOpacity=".75"
            stroke="white"
            strokeOpacity=".8"
          />
          <path
            d="M-17-35L14 12 42-24M14 12L34 31M14 12L-36 35"
            fill="none"
            stroke="white"
            strokeOpacity=".65"
          />
          <path
            d="M-43 35L-5 41 66 8"
            fill="none"
            stroke="white"
            strokeOpacity=".32"
          />
        </g>
      )}
      {bank === "arcade" && (
        <g fill={material} transform="translate(98 56) rotate(-23)">
          <path d="M-29 5H-11V-13H9V5H29V24H9V43H-11V24H-29Z" />
          <rect height="13" width="13" x="35" y="-17" />
          <rect height="14" width="14" x="-40" y="-29" />
        </g>
      )}
      {bank === "classic" && (
        <g transform="translate(92 54) rotate(-14)">
          <rect
            fill="black"
            height="63"
            opacity=".45"
            rx="12"
            width="92"
            x="-39"
            y="-22"
          />
          <rect
            fill={material}
            height="63"
            rx="10"
            width="92"
            x="-46"
            y="-31"
          />
          <rect
            fill="black"
            height="34"
            opacity=".53"
            rx="6"
            width="71"
            x="-35"
            y="-21"
          />
          <path
            d="M-27-4H-18L-12-11 -7 4 0-5H22"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <rect
            fill="white"
            height="3"
            opacity=".55"
            rx="1"
            width="23"
            x="-12"
            y="21"
          />
        </g>
      )}
      <rect
        filter={`url(#${id}-grain)`}
        height="130"
        opacity=".16"
        width="180"
      />
      <rect fill={`url(#${id}-shade)`} height="130" width="180" />
    </svg>
  );
}
