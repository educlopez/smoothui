"use client";

import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export function ExperimentControls({
  onReset,
  onSoundChange,
  sound,
}: {
  onReset: () => void;
  onSoundChange: (sound: boolean) => void;
  sound: boolean;
}) {
  const Icon = sound ? Volume2 : VolumeX;
  return (
    <DemoOptionsPanel>
      <DemoOptionButton
        aria-label="Sound"
        aria-pressed={sound}
        className="justify-between"
        onClick={() => onSoundChange(!sound)}
      >
        <span>Sound</span>
        <Icon aria-hidden="true" size={16} />
      </DemoOptionButton>
      <DemoOptionButton onClick={onReset}>
        <RotateCcw aria-hidden="true" size={14} />
        Reset
      </DemoOptionButton>
    </DemoOptionsPanel>
  );
}
