"use client";
import { Icon } from "@docs/components/icon";

import {
  COFFEE_SHELL,
  CostumeFront,
  CostumeRear,
  type Outfit,
} from "@docs/components/mascot/costumes";
import { HolidayMark } from "@docs/components/mascot/holiday-costumes";
import type { MATERIALS } from "@docs/components/mascot/materials";
import { cameraPose, eyeHeight } from "@docs/components/mascot/pose";
import {
  BODY,
  EYES,
  LEFT_EYE,
  RIGHT_EYE,
} from "@docs/components/mascot/silhouette";
import {
  projectSolid,
  sampleOutline,
  type XY,
} from "@docs/components/mascot/solid";
import { useMascotPose } from "@docs/components/mascot/use-mascot-pose";
import { cn } from "@repo/smoothui-utils";
import {
  type MouseEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type Material = (typeof MATERIALS)[number];

const HOVER_POINTER = "(hover: hover) and (pointer: fine)";

function isCompactToggle(event: MouseEvent<HTMLButtonElement>) {
  const native = event.nativeEvent;
  return (
    event.detail === 0 ||
    (native instanceof PointerEvent && native.pointerType === "touch") ||
    !matchMedia(HOVER_POINTER).matches
  );
}

function tracksPointer(pointerType: string) {
  return pointerType !== "touch" && matchMedia(HOVER_POINTER).matches;
}

export function VolumeMark({
  inspectedAngle = 0,
  sharedMotion,
  material,
  outfit = "bare",
  replay = false,
  small = false,
}: {
  inspectedAngle?: number;
  sharedMotion?: Pick<ReturnType<typeof useMascotPose>, "aim" | "turn">;
  material: Material;
  outfit?: Outfit;
  replay?: boolean;
  small?: boolean;
}) {
  const id = useId();
  const master = useRef<SVGPathElement>(null);
  const [contour, setContour] = useState<XY[]>([]);
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const active = hovered || held || replay;
  const localMotion = useMascotPose(small, active && outfit === "bare");
  const { aim, turn } = sharedMotion ?? localMotion;
  const { move, reset } = localMotion;
  const dressed = outfit !== "bare";
  const [unavailable, setUnavailable] = useState(false);
  const showModel = dressed && !unavailable;
  const body = BODY;

  useLayoutEffect(() => {
    const path = master.current;
    if (!showModel && path) {
      setContour(sampleOutline(path));
    }
  }, [showModel]);

  const pose = cameraPose(aim.head, turn, inspectedAngle);
  const thickness = small ? Math.max(0, Math.min(1, (turn - 0.25) / 0.6)) : 1;
  const shape = projectSolid(
    showModel ? [] : contour,
    pose,
    thickness,
    material,
  );
  const gazeX = inspectedAngle ? 0 : aim.eyes.x * 50;
  const gazeY = inspectedAngle ? 0 : aim.eyes.y * 38;
  const eyeShape = material.rectangularEyes ? EYES : `${LEFT_EYE} ${RIGHT_EYE}`;
  const flat = `${BODY} ${eyeShape}`;
  const coffee =
    outfit in COFFEE_SHELL
      ? COFFEE_SHELL[outfit as keyof typeof COFFEE_SHELL]
      : material;
  const pigments = coffee;
  const shellWalls = pigments.wall;
  const eyeOpen = eyeHeight(aim.eyes, turn, small, Boolean(inspectedAngle));

  const artwork = (
    <>
      {showModel ? (
        <HolidayMark
          onUnavailable={setUnavailable}
          material={material}
          outfit={outfit}
          pose={pose}
          turn={turn}
          small={small}
          gazeX={gazeX}
          gazeY={gazeY}
          eyeOpen={eyeOpen}
        />
      ) : null}
      {!showModel && (
        <svg
          aria-hidden={small || undefined}
          aria-label={small ? undefined : "SmoothUI mascot"}
          className={cn(
            "relative block aspect-square",
            small ? "size-9" : "w-[76%] max-w-[19rem]",
          )}
          data-mascot-turn={turn.toFixed(3)}
          data-mascot-yaw={pose.yaw.toFixed(3)}
          data-mascot-outfit={outfit}
          role={small ? undefined : "img"}
          viewBox={outfit === "bare" ? "-35 -28 582 582" : "-50 -80 612 636"}
        >
          <defs>
            <path d={body} ref={master} />
            <clipPath id={`${id}-costume-body`}>
              <path d={body} />
            </clipPath>
            <linearGradient id={`${id}-shell`} x1="0" x2=".82" y1="0" y2="1">
              <stop stopColor={pigments.cap[0]} />
              <stop offset="1" stopColor={pigments.cap[1]} />
            </linearGradient>
            <radialGradient id={`${id}-shadow`}>
              <stop offset="0" stopColor="#0d131e" stopOpacity=".22" />
              <stop offset="1" stopColor="#0d131e" stopOpacity="0" />
            </radialGradient>
          </defs>
          {!small && (
            <ellipse
              cx="249"
              cy="521"
              fill={`url(#${id}-shadow)`}
              rx="175"
              ry="19"
            />
          )}
          {thickness > 0 && (
            <g>
              <g transform={shape.back}>
                <CostumeRear outfit={outfit} />
              </g>
              <path d={body} fill={material.rim} transform={shape.back} />
              <g data-shell-walls={shape.bands.length}>
                {shape.bands.map(({ d, id: bandId, tone }) => {
                  const value = `rgb(${shellWalls.map((offset) => Math.round(tone * material.wallContrast + offset)).join(" ")})`;
                  return (
                    <path
                      d={d}
                      fill={value}
                      key={bandId}
                      stroke={value}
                      strokeLinejoin="round"
                      strokeWidth="1.25"
                    />
                  );
                })}
              </g>

              {shape.frontVisible ? (
                <g transform={shape.face}>
                  <path d={body} fill={`url(#${id}-shell)`} />
                  {material.faceStyle === "visor" && (
                    <rect
                      x="126"
                      y="154"
                      width="244"
                      height="252"
                      rx="60"
                      fill={material.rim}
                    />
                  )}
                  <CostumeFront
                    clip={`url(#${id}-costume-body)`}
                    outfit={outfit}
                  />
                  <g
                    transform={`translate(${gazeX.toFixed(2)} ${gazeY.toFixed(2)})`}
                    data-mascot-gaze={gazeX.toFixed(1)}
                  >
                    <g
                      transform={`translate(0 ${(256 * (1 - eyeOpen)).toFixed(2)}) scale(1 ${eyeOpen.toFixed(3)})`}
                    >
                      <path
                        d={eyeShape}
                        fill={material.face}
                        paintOrder="stroke"
                        stroke={
                          material.faceStyle === "inset"
                            ? material.rim
                            : undefined
                        }
                        strokeLinejoin="round"
                        strokeWidth="7"
                      />
                    </g>
                  </g>
                </g>
              ) : null}
            </g>
          )}
          {small && turn < 0.55 && (
            <path
              className="fill-foreground"
              d={flat}
              fillRule="evenodd"
              opacity={Math.min(1, (0.55 - turn) * 5)}
              transform={shape.face}
            />
          )}
        </svg>
      )}
    </>
  );

  if (!small) {
    return (
      <div className="frame-box relative grid h-[clamp(18rem,46vw,25rem)] grid-cols-1 place-items-center border-0">
        {artwork}
      </div>
    );
  }

  return (
    <button
      aria-label="Toggle mascot at navbar size"
      aria-pressed={held}
      className="focus-ring grid size-11 shrink-0 place-items-center overflow-visible rounded-lg outline-none"
      onBlur={() => setHeld(false)}
      onClick={(event) => {
        if (isCompactToggle(event)) {
          setHeld(!held);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setHeld(false);
          setHovered(false);
          reset();
        }
      }}
      onPointerEnter={(event) => {
        if (tracksPointer(event.pointerType)) {
          setHovered(true);
          move(event);
        }
      }}
      onPointerLeave={() => {
        setHovered(false);
        reset();
      }}
      onPointerMove={move}
      type="button"
    >
      {dressed ? (
        <Icon className="size-8" preview={{ active, material, outfit }} />
      ) : (
        artwork
      )}
    </button>
  );
}
