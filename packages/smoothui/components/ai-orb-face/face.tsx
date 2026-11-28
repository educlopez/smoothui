"use client";

import { cn } from "@repo/smoothui-utils";
import { Check, CirclePause, Eye, TriangleAlert } from "lucide-react";
import { useRef } from "react";
import { EYES, FOLLOWS_POINTER } from "./data";
import { FACE_STYLES } from "./face-styles";
import { Orb } from "./orb";
import { SpeechCue } from "./speech-cue";
import type { Pose } from "./types";
import { usePointerGaze } from "./use-pointer-gaze";

const CUES = {
  blocked: TriangleAlert,
  done: Check,
  paused: CirclePause,
  review: Eye,
} as const;

function Eyes({ pose }: { pose: Pose }) {
  const [left, right, x, y, spacing] = EYES[pose];
  return (
    <g transform={`translate(${x} ${y})`}>
      {[left, right].map((height, index) => {
        const center = 50 + (index === 0 ? -spacing : spacing);
        if (pose === "done") {
          // Happy eyes: two arcs.
          return (
            <path
              d={`M${center - 5} 50 Q${center} 36 ${center + 5} 50`}
              fill="none"
              key={center}
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="7"
            />
          );
        }
        return (
          <rect
            fill="currentColor"
            height={height}
            key={center}
            rx="5"
            width="10"
            x={center - 5}
            y={48 - height / 2}
          />
        );
      })}
    </g>
  );
}

/**
 * The agent's face: the orb, two eyes whose shape and gaze follow the pose,
 * and a small bubble with a cue (a waveform while speaking, an icon for
 * pause, review, done and blocked). Purely decorative: the conversation
 * stays the source of truth.
 */
export function Face({
  ariaLabel,
  className,
  gaze = true,
  pose,
  reducedMotion,
  size,
}: {
  ariaLabel?: string;
  className?: string;
  gaze?: boolean;
  pose: Pose;
  reducedMotion: boolean;
  size: number | string;
}) {
  const root = useRef<HTMLSpanElement>(null);
  usePointerGaze(
    root,
    gaze && !reducedMotion && FOLLOWS_POINTER.has(pose),
    pose === "speaking" ? 0.68 : 1
  );
  const Cue = pose in CUES ? CUES[pose as keyof typeof CUES] : null;

  return (
    <span
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
      className={cn("sui-agent-orb-face", className)}
      data-pose={pose}
      ref={root}
      role="img"
    >
      {/* biome-ignore lint/suspicious/noUnknownAttribute: React 19 hoists styles with precedence. */}
      <style href="smoothui-agent-orb-face" precedence="default">
        {FACE_STYLES}
      </style>
      {/* Keyed by pose so each change replays its gesture. */}
      <span className="sui-agent-orb-face-acting" data-pose={pose} key={pose}>
        <Orb pose={pose} size={size} />
        <svg
          aria-hidden="true"
          className="sui-agent-orb-face-eyes"
          focusable="false"
          viewBox="0 0 100 100"
        >
          <g className="sui-agent-orb-face-gaze">
            <Eyes pose={pose} />
          </g>
        </svg>
      </span>
      {pose === "speaking" ? <SpeechCue reducedMotion={reducedMotion} /> : null}
      {Cue ? (
        <span className="sui-agent-orb-cue" data-tone={pose}>
          <Cue aria-hidden="true" size={16} />
        </span>
      ) : null}
    </span>
  );
}
