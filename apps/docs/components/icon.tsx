"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { motion, useTransform } from "motion/react";
import { useId } from "react";
import { CostumeLayer, type Preview, useWardrobe } from "./mascot/live-costume";
import { HOLIDAY_BODY, STRAW } from "./mascot/silhouette";
import { type MascotExpression, useMascotMotion } from "./mascot-motion";

interface IconProps {
  bare?: boolean;
  className?: string;
  expression?: MascotExpression;
  preview?: Preview;
  reactionKey?: number;
}

export function Icon({
  bare = false,
  className,
  expression,
  preview,
  reactionKey = 0,
}: IconProps) {
  const mask = useId();
  const motionState = useMascotMotion(expression, reactionKey);
  const { blink, controls, eyeX, eyeY, face, ref } = motionState;
  const wardrobe = useWardrobe(
    bare ? { ...motionState, dressed: false } : motionState,
    preview,
  );
  const { progress } = wardrobe;
  const tilt = useTransform(eyeX, (x) => x * 0.06);
  const squint = 1 - 0.86 * Math.sin(Math.PI * progress) ** 4;
  const opacity = Math.max(0, Math.min(1, (0.61 - progress) / 0.23));
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-grid aspect-square shrink-0 place-items-center align-middle",
        className,
      )}
    >
      <motion.svg
        aria-hidden="true"
        animate={controls}
        className="block size-full"
        data-expression={face}
        data-mascot=""
        ref={ref}
        style={{ overflow: "visible", transformOrigin: "50% 88%" }}
        viewBox="0 0 512 512"
      >
        <defs>
          <mask
            id={mask}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="512"
            height="512"
          >
            <rect width="512" height="512" fill="white" />
            <motion.g data-mascot-gaze="" style={{ x: eyeX, y: eyeY }}>
              <g
                transform={`translate(0 255) scale(1 ${squint}) translate(0 -255)`}
              >
                {[191, 306].map((x) => (
                  <motion.rect
                    key={x}
                    x={x - 18}
                    y={191}
                    width={36}
                    height={128}
                    fill="black"
                    style={{
                      scaleY: blink,
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    }}
                  />
                ))}
              </g>
            </motion.g>
          </mask>
        </defs>
        <motion.g
          style={{ rotate: tilt, transformOrigin: "50% 50%" }}
          opacity={opacity}
        >
          <g
            transform={`translate(256 256) scale(${1 + 0.075 * Math.sin(Math.PI * progress)} ${1 - 0.095 * Math.sin(Math.PI * progress)}) translate(-256 -256)`}
          >
            <path
              d={STRAW}
              fill="currentColor"
              transform={`translate(316 87) scale(${Math.max(0, 1 - progress * 2.7)}) translate(-316 -87)`}
            />
            <path d={HOLIDAY_BODY} fill="currentColor" mask={`url(#${mask})`} />
          </g>
        </motion.g>
      </motion.svg>
      <CostumeLayer wardrobe={wardrobe} motionState={motionState} />
    </span>
  );
}
