"use client";

import DynamicIsland, {
  StatusIsland,
} from "@repo/smoothui/components/dynamic-island";
import { useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { homeTime, type StatusId } from "./portfolio-island/island-status";
import { ReadingPill } from "./portfolio-island/reading";
import {
  STATUS_GLOW,
  StatusPillContent,
  StatusView,
} from "./portfolio-island/status";
import { SongView, SoundView, ThemeView } from "./portfolio-island/views";

const SCENES = {
  dog: "Dog walk",
  reading: "Reading",
  sleep: "Asleep",
  sound: "Sound",
  spotify: "New song",
  theme: "Theme",
  weekend: "Weekend",
  work: "Working",
};
type Scene = keyof typeof SCENES;
const TOUR: readonly [Scene, boolean][] = [
  ["work", false],
  ["work", true],
  ["spotify", true],
  ["dog", false],
  ["dog", true],
  ["theme", true],
  ["weekend", false],
  ["weekend", true],
  ["sound", true],
  ["sleep", false],
  ["sleep", true],
  ["reading", false],
];
const STATUSES = new Set<Scene>(["work", "dog", "weekend", "sleep"]);
const isStatus = (value: Scene): value is StatusId => STATUSES.has(value);
const SONG = {
  albumImageUrl: "/examples/dynamic-island/hybrid-theory.webp",
  artist: "Linkin Park",
  isPlaying: true,
  title: "In the End",
};

export default function PortfolioIslandDemo() {
  const [selected, setScene] = useState<Scene>("work");
  const [tour, setTour] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const step = tour === null ? undefined : TOUR[tour];
  const scene = step?.[0] ?? selected;
  useEffect(() => {
    if (tour === null || reduce) {
      return;
    }
    const next = window.setTimeout(() => {
      setTour((current) =>
        current === null ? null : (current + 1) % TOUR.length
      );
    }, 2600);
    return () => window.clearTimeout(next);
  }, [reduce, tour]);
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const tick = () => setTime(homeTime(new Date()).time);
    tick();
    const interval = setInterval(tick, 30_000);
    return () => clearInterval(interval);
  }, []);

  let content: ReactNode = null;
  switch (scene) {
    case "spotify":
      content = <SongView song={SONG} />;
      break;
    case "theme":
      content = <ThemeView />;
      break;
    case "sound":
      content = <SoundView />;
      break;
    case "reading":
      content = (
        <ReadingPill
          onOpen={() => {
            setTour(null);
            setScene("work");
          }}
          reading={{ progress: 0.64, section: "The design process" }}
        />
      );
      break;
    default:
      break;
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4">
      <div
        className="relative grid h-[260px] w-full place-items-center overflow-hidden rounded-xl bg-smooth-100 px-4 ring-1 ring-foreground/8"
        data-island-scene={scene}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[length:14px_14px] bg-[radial-gradient(currentColor_1px,transparent_1px)] text-foreground/10"
        />
        <StatusIsland
          className="sm:scale-125"
          detail={
            isStatus(scene) ? <StatusView id={scene} time={time} /> : null
          }
          label={scene === "work" ? "Whispering to agents" : SCENES[scene]}
          onToggle={() => {
            if (tour !== null) {
              setScene(scene);
              setTour(null);
            }
          }}
          openOverride={step?.[1]}
          palette={isStatus(scene) ? STATUS_GLOW[scene] : undefined}
          pill={isStatus(scene) ? <StatusPillContent id={scene} /> : null}
          sceneContent={isStatus(scene) ? undefined : content}
          sceneKey={scene}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          aria-label="Island scene"
          label="Scene"
          options={Object.entries(SCENES).map(([value, label]) => ({
            label,
            value,
          }))}
          disabled={time === "--:--"}
          onChange={(event) => {
            setTour(null);
            setScene(event.target.value as Scene);
          }}
          value={scene}
        />
        <DemoOptionButton
          aria-label={tour === null ? "Play tour" : "Stop tour"}
          onClick={() => {
            if (tour !== null) {
              setScene(scene);
              setTour(null);
              return;
            }
            if (!reduce) {
              setTour(0);
            }
          }}
          disabled={Boolean(reduce)}
          type="button"
        >
          {tour === null ? "Play tour" : "Stop tour"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}

function ViewsDemo() {
  return (
    <div className="flex min-h-64 items-center justify-center">
      <DynamicIsland />
    </div>
  );
}

export const demoScenes = {
  "Built-in views": ViewsDemo,
  Features: PortfolioIslandDemo,
};
