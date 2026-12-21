"use client";

import DynamicIsland, {
  StatusIsland,
} from "@repo/smoothui/components/dynamic-island";
import { useInView, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import ReferenceScene from "./island-ruler";
import { homeTime, type StatusId } from "./portfolio-island/island-status";
import { ReadingPill } from "./portfolio-island/reading";
import {
  STATUS_GLOW,
  StatusPillContent,
  StatusView,
} from "./portfolio-island/status";
import { SongView, SoundView, ThemeView } from "./portfolio-island/views";
import SplitScene from "./split-activity";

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

export function IslandTourDemo({ autoplay = false }: { autoplay?: boolean }) {
  const [selected, setScene] = useState<Scene>("work");
  const [tour, setTour] = useState<number | null>(autoplay ? 0 : null);
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.5 });
  const reduce = useReducedMotion();
  const step = tour === null || (autoplay && reduce) ? undefined : TOUR[tour];
  const scene = step?.[0] ?? selected;
  const shouldPlay = tour !== null && !reduce && (!autoplay || inView);
  useEffect(() => {
    if (!shouldPlay) {
      return;
    }
    const next = window.setInterval(() => {
      if (!document.hidden) {
        setTour((current) =>
          current === null ? null : (current + 1) % TOUR.length,
        );
      }
    }, 2600);
    return () => window.clearInterval(next);
  }, [shouldPlay]);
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
    <div className="mx-auto flex w-full max-w-lg flex-col items-center">
      <div
        aria-hidden={autoplay || undefined}
        className={
          autoplay
            ? "@container grid min-h-60 w-full place-items-center"
            : "grid min-h-60 w-full place-items-center px-4"
        }
        data-island-scene={scene}
        inert={autoplay}
        ref={stage}
      >
        <StatusIsland
          className={autoplay ? "[--island-width:100cqw]" : "sm:scale-125"}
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
      {!autoplay && (
        <DemoOptionsPanel>
          <DemoOptionSelect
            aria-label="Island scene"
            label="Scene"
            options={Object.entries(SCENES).map(([value, label]) => ({
              label,
              value,
            }))}
            disabled={time === "--:--"}
            onValueChange={(selectedValue) => {
              setTour(null);
              setScene(selectedValue as Scene);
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
      )}
    </div>
  );
}

export default function PortfolioIslandDemo() {
  return <IslandTourDemo />;
}

function ViewsDemo() {
  const [view, setView] = useState("idle");
  const options = [
    { label: "Weather", value: "idle" },
    { label: "Call", value: "ring" },
    { label: "Timer", value: "timer" },
    { label: "Notification", value: "notification" },
    { label: "Music", value: "music" },
  ] as const;

  return (
    <div className="flex min-h-64 w-full flex-col items-center justify-center">
      <DynamicIsland
        showControls={false}
        view={options.find(({ value }) => value === view)?.value ?? "idle"}
      />
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Island view"
          onValueChange={(selectedValue) => setView(selectedValue)}
          options={options}
          value={view}
        />
      </DemoOptionsPanel>
    </div>
  );
}

export const demoScenes = {
  "Built-in views": ViewsDemo,
  Features: PortfolioIslandDemo,
  "Ruler timer": ReferenceScene,
  "Split activity": SplitScene,
};
