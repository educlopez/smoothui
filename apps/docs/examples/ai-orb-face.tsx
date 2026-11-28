"use client";

import AIOrbFace, {
  DEFAULT_SIZE,
  MAX_SIZE,
  MIN_SIZE,
  POSES,
  type Pose,
  useOrbFaceTurn,
} from "@repo/smoothui/components/ai-orb-face";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

const POSE_OPTIONS = POSES.map((pose) => ({
  label: pose[0].toUpperCase() + pose.slice(1),
  value: pose,
}));

export default function AIOrbFaceDemo() {
  const [manual, setManual] = useState<Pose>("idle");
  const [size, setSize] = useState(DEFAULT_SIZE);
  const turn = useOrbFaceTurn();
  const pose = turn.pose ?? manual;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4">
      <div className="grid min-h-72 w-full place-items-center rounded-xl bg-smooth-100">
        <AIOrbFace pose={pose} size={size} />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          aria-label="Agent pose"
          label="Pose"
          options={POSE_OPTIONS}
          value={pose}
          onChange={(event) => {
            turn.stop();
            setManual(event.target.value as Pose);
          }}
        />
        <DemoOptionRange
          aria-label="Orb size"
          label="Size"
          unit="px"
          max={MAX_SIZE}
          min={MIN_SIZE}
          onChange={(event) => setSize(event.currentTarget.valueAsNumber)}
          step={4}
          value={size}
        />
        <DemoOptionButton
          type="button"
          onClick={() => {
            setManual("idle");
            if (turn.playing) {
              turn.stop();
            } else {
              turn.play();
            }
          }}
        >
          {turn.playing ? "Stop" : "Play turn"}
        </DemoOptionButton>
        <DemoOptionButton
          aria-label="Randomize"
          onClick={() => {
            turn.stop();
            setManual(
              POSES[Math.floor(Math.random() * POSES.length)] ?? "idle"
            );
            setSize(
              MIN_SIZE +
                4 * Math.floor(Math.random() * ((MAX_SIZE - MIN_SIZE) / 4 + 1))
            );
          }}
          type="button"
        >
          Randomize
        </DemoOptionButton>
        <DemoOptionButton
          aria-label="Reset"
          onClick={() => {
            turn.stop();
            setManual("idle");
            setSize(DEFAULT_SIZE);
          }}
          type="button"
        >
          Reset
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
