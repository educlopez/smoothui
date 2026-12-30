import { cn } from "@repo/smoothui-utils";
import type { ReactNode } from "react";
import {
  type AgentCharacterAccessory,
  type BodyShape,
  type Box,
  round,
  type Tones,
} from "./characters";

interface LayerProps {
  children: ReactNode;
  className?: string;
  part?: string;
}

/**
 * Every moving piece is its own SVG, so the browser rasterises the blurs once
 * and only composites the transform afterwards.
 */
export const Layer = ({ children, className, part }: LayerProps) => (
  <svg
    aria-hidden="true"
    className={cn(
      "absolute inset-0 block size-full overflow-visible",
      className,
    )}
    data-part={part}
    focusable="false"
    viewBox="0 0 200 200"
  >
    {children}
  </svg>
);

interface GummyProps {
  /** Blur scale; small pieces need less. */
  blur?: number;
  box: Box;
  children?: ReactNode;
  d: string;
  id: string;
  shine?: number;
  tones: Tones;
}

/** The material: gradient, deep core, bounce light, lit rim and a soft shine. */
export const Gummy = ({
  blur = 1,
  box: [x, y, width, height],
  children,
  d,
  id,
  shine = 0.34,
  tones: [top, mid, low, rim],
}: GummyProps) => {
  const shineX = round(x + width * 0.3);
  const shineY = round(y + height * 0.17);
  const blurs = { core: 11, edge: 1.1, rim: 4.5 };
  return (
    <>
      <defs>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={`${id}-fill`}
          x1={round(x + width * 0.42)}
          x2={round(x + width * 0.55)}
          y1={y}
          y2={round(y + height)}
        >
          <stop offset="0" stopColor={top} />
          <stop offset=".5" stopColor={mid} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={`${id}-light`}
          x1="0"
          x2="0"
          y1={y}
          y2={round(y + height)}
        >
          <stop offset="0" stopColor={rim} stopOpacity=".95" />
          <stop offset=".5" stopColor={rim} stopOpacity=".5" />
          <stop offset="1" stopColor={rim} stopOpacity=".9" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path clipRule="evenodd" d={d} />
        </clipPath>
        {Object.entries(blurs).map(([name, deviation]) => (
          <filter
            colorInterpolationFilters="sRGB"
            height="200%"
            id={`${id}-${name}`}
            key={name}
            width="200%"
            x="-50%"
            y="-50%"
          >
            <feGaussianBlur stdDeviation={round(deviation * blur)} />
          </filter>
        ))}
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <path d={d} fill={`url(#${id}-fill)`} />
        <ellipse
          cx={round(x + width * 0.54)}
          cy={round(y + height * 0.4)}
          fill={top}
          filter={`url(#${id}-core)`}
          opacity=".75"
          rx={round(width * 0.32)}
          ry={round(height * 0.27)}
        />
        <ellipse
          cx={round(x + width * 0.5)}
          cy={round(y + height)}
          fill={rim}
          filter={`url(#${id}-core)`}
          opacity=".8"
          rx={round(width * 0.4)}
          ry={round(height * 0.17)}
        />
        <path
          d={d}
          fill="none"
          filter={`url(#${id}-rim)`}
          stroke={`url(#${id}-light)`}
          strokeWidth={round(11 * blur)}
        />
        <path
          d={d}
          fill="none"
          filter={`url(#${id}-edge)`}
          opacity=".75"
          stroke={`url(#${id}-light)`}
          strokeWidth={round(2.6 * blur)}
        />
        {shine > 0 ? (
          <ellipse
            cx={shineX}
            cy={shineY}
            fill="#fff"
            filter={`url(#${id}-rim)`}
            opacity={shine}
            rx={round(width * 0.15)}
            ry={round(height * 0.055)}
            transform={`rotate(-28 ${shineX} ${shineY})`}
          />
        ) : null}
        {children}
      </g>
    </>
  );
};

interface AccessoryProps {
  body: BodyShape;
  id: string;
  tones: Tones;
}

/** Scales a piece drawn for a 128px wide body to the real one. */
const fitX = (body: BodyShape, height: number) => {
  const scale = (body.halfAt(height) + 7) / 64;
  return `translate(${CENTER} 0) scale(${scale.toFixed(3)} 1) translate(-${CENTER} 0)`;
};

const CENTER = 100;
const MIRROR = "matrix(-1 0 0 1 200 0)";

const Scarf = ({ body, id, tones }: AccessoryProps) => {
  const fit = fitX(body, 128);
  return (
    <>
      <Layer>
        <g transform={fit}>
          <Gummy
            blur={0.75}
            box={[35, 109, 130, 48]}
            d="M46 111C39 109 35 116 36 125C37 136 43 143 53 147C83 160 118 160 148 147C158 143 163 136 164 125C165 116 161 109 154 111C122 127 78 127 46 111Z"
            id={`${id}-band`}
            shine={0}
            tones={tones}
          />
        </g>
      </Layer>
      <Layer part="tail">
        <Gummy
          blur={0.6}
          box={[117, 140, 38, 44]}
          d="M118 146C122 141 138 139 143 144C149 152 153 164 154 174C154 181 149 184 143 183L129 182C122 181 120 178 120 172Z"
          id={`${id}-tail`}
          shine={0}
          tones={tones}
        />
      </Layer>
      <Layer>
        <Gummy
          blur={0.6}
          box={[115, 121, 35, 32]}
          d="M116 132C117 124 126 121 135 122C145 123 150 130 149 139C148 149 140 153 131 152C121 151 115 143 116 132Z"
          id={`${id}-knot`}
          shine={0.3}
          tones={tones}
        />
      </Layer>
    </>
  );
};

const WING_PARTS = [
  {
    blur: 0.55,
    box: [29, 114, 53, 46],
    d: "M80 116C62 112 34 122 31 141C29 157 45 164 59 156C73 148 82 132 80 116Z",
    name: "low",
    shine: 0,
  },
  {
    blur: 0.7,
    box: [10, 42, 70, 68],
    d: "M78 108C58 112 22 104 13 78C5 54 21 38 42 45C64 53 80 80 78 108Z",
    name: "high",
    shine: 0.5,
  },
] as const;

const Wings = ({ body, id, tones }: AccessoryProps) => {
  const spread = Math.max(-10, Math.min(8, body.halfAt(100) - 53));
  return ["left", "right"].map((side) => (
    <Layer key={side} part={`wing-${side}`}>
      <g transform={side === "right" ? MIRROR : undefined}>
        <g transform={`translate(${(-spread).toFixed(2)} 0)`}>
          {WING_PARTS.map(({ name, ...part }) => (
            <Gummy
              id={`${id}-${side}-${name}`}
              key={name}
              tones={tones}
              {...part}
            />
          ))}
        </g>
      </g>
    </Layer>
  ));
};

const PartyHat = ({ body, id, tones }: AccessoryProps) => (
  <Layer part="hat">
    <g
      transform={`translate(88 ${(body.topAt(88) + 9).toFixed(2)}) rotate(-12)`}
    >
      <Gummy
        blur={0.55}
        box={[-25, -43, 50, 52]}
        d="M-24 0L-5 -38C-3 -43 3 -43 5 -38L24 0C26 4 24 6 20 7C8 10 -8 10 -20 7C-24 6 -26 4 -24 0Z"
        id={`${id}-hat`}
        shine={0.2}
        tones={tones}
      >
        <path
          d="M-24 -9Q0 1 24 -9M-17 -24Q0 -16 17 -24"
          fill="none"
          opacity=".7"
          stroke="#fff"
          strokeWidth="4.5"
        />
      </Gummy>
      <circle cy="-43" fill="#fff" r="7" />
      <circle cx="1" cy="-41" fill={tones[2]} opacity=".5" r="5" />
    </g>
  </Layer>
);

const BowTie = ({ id, tones }: AccessoryProps) => (
  <Layer part="bow">
    {["left", "right"].map((side) => (
      <g key={side} transform={side === "right" ? MIRROR : undefined}>
        <Gummy
          blur={0.5}
          box={[66, 131, 32, 28]}
          d="M97 142C90 134 77 128 70 132C65 136 65 154 70 158C77 162 90 156 97 148Z"
          id={`${id}-${side}`}
          shine={0}
          tones={tones}
        />
      </g>
    ))}
    <Gummy
      blur={0.4}
      box={[91, 136, 18, 18]}
      d="M91 145C91 138 95 136 100 136C105 136 109 138 109 145C109 152 105 154 100 154C95 154 91 152 91 145Z"
      id={`${id}-knot`}
      shine={0.3}
      tones={tones}
    />
  </Layer>
);

const Horns = ({ body, id, tones }: AccessoryProps) => {
  const base = body.topAt(68) + 5;
  return (
    <Layer>
      {["left", "right"].map((side) => (
        <g key={side} transform={side === "right" ? MIRROR : undefined}>
          <g transform={`translate(68 ${base.toFixed(2)}) rotate(-10)`}>
            <Gummy
              blur={0.45}
              box={[-22, -32, 34, 42]}
              d="M-11 8C-13 -6 -11 -16 -20 -25C-23 -29 -20 -32 -15 -31C2 -28 12 -12 12 8C6 12 -6 12 -11 8Z"
              id={`${id}-${side}`}
              shine={0}
              tones={tones}
            />
          </g>
        </g>
      ))}
    </Layer>
  );
};

const Halo = ({ body, id, tones }: AccessoryProps) => (
  <Layer part="halo">
    <g transform={`translate(100 ${(body.box[1] - 17).toFixed(2)})`}>
      <Gummy
        blur={0.35}
        box={[-34, -11, 68, 22]}
        d="M-34 0A34 11 0 1 0 34 0A34 11 0 1 0 -34 0ZM-23 -.5A23 5 0 1 0 23 -.5A23 5 0 1 0 -23 -.5Z"
        id={`${id}-halo`}
        shine={0}
        tones={tones}
      />
    </g>
  </Layer>
);

type Renderer = (props: AccessoryProps) => ReactNode;

export const ACCESSORY_BACK: Partial<
  Record<AgentCharacterAccessory, Renderer>
> = { horns: Horns, wings: Wings };

export const ACCESSORY_FRONT: Partial<
  Record<AgentCharacterAccessory, Renderer>
> = { "bow-tie": BowTie, halo: Halo, "party-hat": PartyHat, scarf: Scarf };

/** Contact shadow the accessory drops on the body. */
export const ACCESSORY_SHADE: Partial<Record<AgentCharacterAccessory, string>> =
  {
    "bow-tie": "M68 146Q100 158 132 146L132 160Q100 172 68 160Z",
    scarf: "M20 128Q100 164 180 128L180 148Q100 184 20 148Z",
  };

/** Lid relief of the cup; it fades behind the eyes so they stay legible. */
export const CupRelief = ({ id }: { id: string }) => (
  <>
    <path
      d="M40 104Q100 111 160 104"
      fill="none"
      filter={`url(#${id}-soft)`}
      opacity=".5"
      stroke="#c20a6c"
      strokeWidth="7"
    />
    <path
      d="M47 81Q100 87 153 81"
      fill="none"
      filter={`url(#${id}-line)`}
      opacity=".6"
      stroke="#ffe4f3"
      strokeWidth="2.4"
    />
    <path
      d="M47 96.5Q100 103 153 96.5"
      fill="none"
      filter={`url(#${id}-line)`}
      opacity=".4"
      stroke="#ffc4e3"
      strokeWidth="2"
    />
    <rect
      fill="#ee2a93"
      filter={`url(#${id}-soft)`}
      height="50"
      opacity=".92"
      rx="20"
      width="68"
      x="66"
      y="66"
    />
  </>
);

export const Straw = ({ id, tones }: { id: string; tones: Tones }) => (
  <Layer part="straw">
    <Gummy
      blur={0.38}
      box={[112, 15, 47, 39]}
      d="M112 52L124 19C125.2 15.6 128 14.4 131 15.6L155.5 26.2C158.4 27.5 159.4 30 158.3 32.8C157 35.8 154.4 36.7 151.5 35.5L133 27.5L122 54Z"
      id={`${id}-straw`}
      shine={0}
      tones={tones}
    />
  </Layer>
);
