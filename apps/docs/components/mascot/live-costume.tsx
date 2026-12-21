"use client";
import { useMotionValueEvent } from "motion/react";
import { useEffect, useState } from "react";
import type { useMascotMotion } from "../mascot-motion";
import type { Outfit } from "./costumes";
import type { HolidayMark } from "./holiday-costumes";
import { MATERIALS } from "./materials";
import { cameraPose, eyeHeight } from "./pose";
import { useMascotPose } from "./use-mascot-pose";

const festive = [
  "bauble",
  "ski",
  "snowboard",
  "santa",
  "elf",
  "tree",
  "reindeer",
  "winter",
  "lights",
  "snowman",
] as const;
export interface Preview {
  active: boolean;
  material: (typeof MATERIALS)[number];
  outfit: Exclude<Outfit, "bare">;
}
type MotionState = ReturnType<typeof useMascotMotion>;

export function useWardrobe(
  { dressed: interactive, visible, reduced }: MotionState,
  preview?: Preview,
) {
  const dressed =
    visible && !reduced && (preview ? preview.active : interactive);
  const [index, setIndex] = useState(-1);
  const [Model, setModel] = useState<typeof HolidayMark | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const { turn } = useMascotPose(true, dressed && !!Model && !unavailable);
  useEffect(() => {
    if (dressed) {
      setIndex((i) => (i + 1) % festive.length);
    }
  }, [dressed]);
  useEffect(() => {
    if (!dressed || Model || unavailable) {
      return;
    }
    let cancelled = false;
    import("./holiday-costumes")
      .then(({ HolidayMark: Renderer }) => {
        if (!cancelled) {
          setModel(() => Renderer);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUnavailable(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [dressed, Model, unavailable]);
  // Release WebGL when a page of installer buttons is scrolled out of view.
  const progress = visible && !reduced && !unavailable ? turn : 0;
  return {
    Model,
    material: preview?.material ?? MATERIALS[0],
    mounted: visible && !reduced && !unavailable && (dressed || turn > 0),
    outfit: preview?.outfit ?? festive[Math.max(0, index)],
    progress,
    setUnavailable,
  };
}

export function CostumeLayer({
  wardrobe,
  motionState,
}: {
  wardrobe: ReturnType<typeof useWardrobe>;
  motionState: MotionState;
}) {
  const { Model, progress, outfit, setUnavailable, mounted } = wardrobe;
  const { blink, eyeX, eyeY } = motionState;
  const [, redraw] = useState(0);
  const update = () => {
    if (mounted) {
      redraw((frame) => frame + 1);
    }
  };
  useMotionValueEvent(eyeX, "change", update);
  useMotionValueEvent(eyeY, "change", update);
  useMotionValueEvent(blink, "change", update);
  if (!(Model && mounted)) {
    return null;
  }
  const direction = {
    x: Math.tanh(eyeX.get() / 16),
    y: Math.tanh(eyeY.get() / 14),
  };
  return (
    <span
      className="pointer-events-none absolute grid size-[136%] place-items-center [&_canvas]:size-full"
      style={{ opacity: Math.min(1, Math.max(0, (progress - 0.27) / 0.25)) }}
    >
      <Model
        small
        material={wardrobe.material}
        outfit={outfit}
        onUnavailable={setUnavailable}
        pose={cameraPose(direction, progress, 0)}
        turn={progress}
        gazeX={direction.x * 46}
        gazeY={direction.y * 36}
        eyeOpen={blink.get() * eyeHeight(direction, progress, true, false)}
      />
    </span>
  );
}
