"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  useId,
  useRef,
  useState,
} from "react";
import { useLoopInView } from "../../lib/animation";
import {
  type AgentCharacterAccessory,
  type AgentCharacterBody,
  type AgentCharacterPalette,
  BODIES,
  getAgentCharacter,
  hashSeed,
  PALETTES,
} from "./characters";
import { useGaze } from "./gaze";
import {
  ACCESSORY_BACK,
  ACCESSORY_FRONT,
  ACCESSORY_SHADE,
  CupRelief,
  Gummy,
  Layer,
  Straw,
} from "./parts";
import { CHARACTER_STYLES } from "./styles";

export type AgentCharacterState = "idle" | "thinking" | "speaking" | "sleeping";

export type AgentCharacterProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "children"
> & {
  /** Name of the agent. The same name always gets the same character */
  seed: string;
  /** Width and height in pixels. At 28 or less the glow is dropped and the eyes grow */
  size?: number;
  /** What the agent is doing */
  state?: AgentCharacterState;
  /** Overrides the body picked from the seed */
  body?: AgentCharacterBody;
  /** Overrides the colours picked from the seed */
  palette?: AgentCharacterPalette;
  /** Overrides the accessory picked from the seed. The SmoothUI cup never wears one */
  accessory?: AgentCharacterAccessory;
  /** Eyes follow the mouse */
  gaze?: boolean;
  /** Breathing, blinking and accessory motion. Always off with reduced motion */
  animated?: boolean;
};

const COMPACT_SIZE = 28;
const COMPACT_EYES = 1.25;
const EYE_Y = 92;
const EYE_CENTER = 104;
const CUP_CENTER = 100.3;
const MOUTH_X = 103;
const MOUTH_Y = 119;
const PHASES = 52;
const UNSAFE_ID = /[^\w-]/g;

const percent = (value: number) => `${value / 2}%`;

const CapsuleEye = ({ x }: { x: number }) => (
  <rect
    height="30"
    rx="7"
    transform={`rotate(8 ${x} ${EYE_Y})`}
    width="14"
    x={x - 7}
    y="77"
  />
);

const AgentCharacter = ({
  accessory,
  animated = true,
  "aria-label": ariaLabel,
  body,
  className,
  gaze = true,
  palette,
  seed,
  size = 96,
  state = "idle",
  style,
  ...props
}: AgentCharacterProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const id = `agent${useId().replace(UNSAFE_ID, "")}`;
  const reduceMotion = useReducedMotion();
  const inView = useLoopInView(ref);

  const picked = getAgentCharacter(seed);
  const bodyName = body ?? picked.body;
  const isCup = bodyName === "smoothui";
  const paletteName = palette ?? picked.palette;
  const accessoryName = isCup ? "none" : (accessory ?? picked.accessory);
  const look = `${bodyName}-${paletteName}-${accessoryName}`;

  // Pop only when the character changes, never on first paint.
  const [shown, setShown] = useState({ changes: 0, look });
  if (shown.look !== look) {
    setShown({ changes: shown.changes + 1, look });
  }

  const canMove = animated && !reduceMotion;
  useGaze(
    ref,
    gaze && canMove && inView && (state === "idle" || state === "speaking"),
  );

  const shape = BODIES[bodyName];
  const { eye, tones, trim } = PALETTES[paletteName];
  const [faceX, faceY] = shape.face;
  const eyeX = (isCup ? CUP_CENTER : EYE_CENTER) + faceX;
  const eyeY = EYE_Y + faceY;
  const compact = size <= COMPACT_SIZE;
  const Back = ACCESSORY_BACK[accessoryName];
  const Front = ACCESSORY_FRONT[accessoryName];
  const shade = ACCESSORY_SHADE[accessoryName];
  const accessoryProps = { body: shape, id: `${id}-extra`, tones: trim };
  const faceScale = compact
    ? `translate(${eyeX} ${eyeY}) scale(${COMPACT_EYES}) translate(${-eyeX} ${-eyeY})`
    : undefined;

  return (
    <span
      aria-label={ariaLabel ?? seed}
      className={cn("relative inline-block shrink-0 select-none", className)}
      data-motion={canMove ? "on" : "off"}
      data-paused={inView ? undefined : ""}
      data-slot="agent-character"
      data-state={state}
      ref={ref}
      role="img"
      style={
        {
          "--agent-eye-x": percent(eyeX),
          "--agent-eye-y": percent(eyeY),
          "--agent-mouth-x": percent(MOUTH_X + faceX),
          "--agent-mouth-y": percent(MOUTH_Y - 2 + faceY),
          "--agent-phase": `${-(hashSeed(seed) % PHASES) / 10}s`,
          height: size,
          width: size,
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {/* biome-ignore lint/suspicious/noUnknownAttribute: React 19 hoists and dedupes styles by href and precedence */}
      <style href="smoothui-agent-character" precedence="default">
        {CHARACTER_STYLES}
      </style>
      {compact ? null : (
        <Layer part="glow">
          <defs>
            <filter
              height="700%"
              id={`${id}-glow`}
              width="220%"
              x="-60%"
              y="-300%"
            >
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter
              height="1100%"
              id={`${id}-glow-core`}
              width="160%"
              x="-30%"
              y="-500%"
            >
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>
          <ellipse
            cx="100"
            cy="177"
            fill={tones[1]}
            filter={`url(#${id}-glow)`}
            opacity=".6"
            rx="50"
            ry="8"
          />
          <ellipse
            cx="100"
            cy="175"
            fill={tones[2]}
            filter={`url(#${id}-glow-core)`}
            opacity=".75"
            rx="27"
            ry="3.5"
          />
        </Layer>
      )}
      <span
        className="absolute inset-0 block"
        data-changed={shown.changes > 0 ? "" : undefined}
        data-part="pop"
        key={shown.changes}
      >
        <span className="absolute inset-0 block" data-part="squash">
          {isCup ? <Straw id={id} tones={trim} /> : null}
          {Back ? <Back {...accessoryProps} /> : null}
          <Layer>
            <defs>
              <filter
                height="700%"
                id={`${id}-soft`}
                width="140%"
                x="-20%"
                y="-300%"
              >
                <feGaussianBlur stdDeviation="3" />
              </filter>
              <filter
                height="700%"
                id={`${id}-line`}
                width="140%"
                x="-20%"
                y="-300%"
              >
                <feGaussianBlur stdDeviation=".9" />
              </filter>
            </defs>
            <Gummy box={shape.box} d={shape.d} id={`${id}-body`} tones={tones}>
              {isCup ? <CupRelief id={id} /> : null}
              {shade ? (
                <path
                  d={shade}
                  fill={tones[0]}
                  filter={`url(#${id}-soft)`}
                  opacity=".6"
                />
              ) : null}
            </Gummy>
          </Layer>
          <span className="absolute inset-0 block" data-part="look">
            <span className="absolute inset-0 block" data-part="awake">
              <Layer part="lid">
                <g fill={eye} transform={faceScale}>
                  {isCup ? (
                    <>
                      <rect
                        height="38.4"
                        rx="2.2"
                        width="11.4"
                        x="77.3"
                        y="72"
                      />
                      <rect
                        height="38.4"
                        rx="2.2"
                        width="11.4"
                        x="111.9"
                        y="72"
                      />
                    </>
                  ) : (
                    <g transform={`translate(${faceX} ${faceY})`}>
                      <CapsuleEye x={90} />
                      <CapsuleEye x={118} />
                    </g>
                  )}
                </g>
              </Layer>
            </span>
            <Layer part="asleep">
              <g transform={faceScale}>
                <path
                  d={
                    isCup
                      ? "M75 92q8 8 16 0M109.6 92q8 8 16 0"
                      : "M81 94q8 8 16 0M110 94q8 8 16 0"
                  }
                  fill="none"
                  stroke={eye}
                  strokeLinecap="round"
                  strokeWidth="6"
                  transform={`translate(${faceX} ${faceY})`}
                />
              </g>
            </Layer>
            {isCup ? null : (
              <Layer part="mouth">
                <ellipse
                  cx={MOUTH_X + faceX}
                  cy={MOUTH_Y + faceY}
                  fill={eye}
                  rx="7"
                  ry="6"
                />
              </Layer>
            )}
          </span>
          {Front ? <Front {...accessoryProps} /> : null}
        </span>
      </span>
    </span>
  );
};

export default AgentCharacter;
