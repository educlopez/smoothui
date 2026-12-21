"use client";

import { cn } from "@repo/smoothui-utils";
import {
  Bell,
  CloudLightning,
  Music2,
  Pause,
  Phone,
  Play,
  SkipBack,
  SkipForward,
  Timer as TimerIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT, spring } from "../../lib/animation";
import { IslandSurface } from "./island-surface";
import { PALETTES, type Press } from "./press-glow";

export { IslandSurface } from "./island-surface";
export type { Palette, Press } from "./press-glow";
export { StatusIsland, type StatusIslandProps } from "./status-island";

const TIMER_INTERVAL_MS = 1000;
const TIMER_SECONDS = 60;

// Idle Component with Weather
const DefaultIdle = () => (
  <div className="flex min-h-10 items-center gap-2 px-3.5">
    <CloudLightning aria-hidden="true" className="size-4 text-amber-ink" />
    <span className="font-medium text-sm">Stormy · 12°C</span>
  </div>
);

// Ring Component
const DefaultRing = () => (
  <div className="flex w-64 max-w-full items-center gap-3 px-3.5 py-2.5">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-green-ink">
      <Phone aria-hidden="true" className="size-4" />
    </span>
    <div className="flex-1">
      <p className="font-medium text-sm">Incoming Call</p>
      <p className="text-muted-foreground text-xs">Guillermo Rauch</p>
    </div>
    <span aria-hidden="true" className="size-1.5 rounded-full bg-green-ink" />
  </div>
);

// Timer Component
const DefaultTimer = () => {
  const [time, setTime] = useState(TIMER_SECONDS);
  const reduce = useReducedMotion();

  useEffect(() => {
    const endsAt = Date.now() + TIMER_SECONDS * TIMER_INTERVAL_MS;
    const timer = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((endsAt - Date.now()) / TIMER_INTERVAL_MS),
      );
      setTime(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
      }
    }, TIMER_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex w-64 max-w-full items-center gap-3 px-3.5 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-amber-ink">
        <TimerIcon aria-hidden="true" className="size-4" />
      </span>
      <div className="flex-1">
        <p className="font-medium text-sm">Timer</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          {time > 0 ? `${time}s remaining` : "Time’s up"}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="h-1 w-16 overflow-hidden rounded-full bg-accent"
      >
        <motion.div
          animate={{ scaleX: time / TIMER_SECONDS }}
          className="h-full w-full origin-left bg-amber-ink"
          initial={false}
          transition={
            reduce ? DURATION_INSTANT : { duration: 0.2, ease: EASE_OUT }
          }
        />
      </div>
    </div>
  );
};

// Notification Component
const Notification = () => (
  <div className="flex w-64 max-w-full items-center gap-3 px-3.5 py-2.5">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-amber-ink">
      <Bell aria-hidden="true" className="size-4" />
    </span>
    <div className="flex-1">
      <p className="font-medium text-sm">New Message</p>
      <p className="text-muted-foreground text-xs">
        You have a new notification!
      </p>
    </div>
    <span className="rounded-md bg-accent px-2 py-0.5 text-amber-ink text-xs">
      1
    </span>
  </div>
);

// Music Player Component
const MusicPlayer = () => {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="flex w-80 max-w-full items-center gap-2 px-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-brand-ink">
        <Music2 aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm">Lofi Chill Beats</p>
        <p className="truncate text-muted-foreground text-xs">DJ Smooth</p>
      </div>
      <button
        aria-label="Previous track"
        className="focus-ring state-transition grid size-10 shrink-0 place-items-center rounded-lg outline-none hover:bg-accent"
        onClick={() => setPlaying(false)}
        type="button"
      >
        <SkipBack aria-hidden="true" className="size-4" />
      </button>
      <button
        aria-label={playing ? "Pause" : "Play"}
        className="focus-ring state-transition grid size-10 shrink-0 place-items-center rounded-lg bg-accent outline-none hover:bg-muted"
        onClick={() => setPlaying((p) => !p)}
        type="button"
      >
        {playing ? (
          <Pause aria-hidden="true" className="size-4" />
        ) : (
          <Play aria-hidden="true" className="size-4" />
        )}
      </button>
      <button
        aria-label="Next track"
        className="focus-ring state-transition grid size-10 shrink-0 place-items-center rounded-lg outline-none hover:bg-accent"
        onClick={() => setPlaying(true)}
        type="button"
      >
        <SkipForward aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
};

type View = "idle" | "ring" | "timer" | "notification" | "music";

const VIEWS = [
  { icon: CloudLightning, id: "idle" },
  { icon: Phone, id: "ring" },
  { icon: TimerIcon, id: "timer" },
  { icon: Bell, id: "notification" },
  { icon: Music2, id: "music" },
] as const;

export interface DynamicIslandProps {
  className?: string;
  idleContent?: ReactNode;
  onViewChange?: (view: View) => void;
  ringContent?: ReactNode;
  /** Hide the built-in switcher when controls are provided elsewhere. */
  showControls?: boolean;
  timerContent?: ReactNode;
  view?: View;
}

export default function DynamicIsland({
  view: controlledView,
  onViewChange,
  idleContent,
  ringContent,
  timerContent,
  showControls = true,
  className = "",
}: DynamicIslandProps) {
  const [internalView, setInternalView] = useState<View>("idle");
  const [press, setPress] = useState<Press | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const pressId = useRef(0);
  const playPress = (event: MouseEvent<HTMLButtonElement>) => {
    const box = surface.current?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const x = event.detail ? event.clientX - box.left : box.width / 2;
    pressId.current += 1;
    setPress({
      id: pressId.current,
      x: Math.max(0, Math.min(box.width, x)),
      y: box.height / 2,
    });
  };

  const selectionId = useId();
  const shouldReduceMotion = useReducedMotion();

  const view = controlledView ?? internalView;

  const content = (() => {
    switch (view) {
      case "ring":
        return ringContent ?? <DefaultRing />;
      case "timer":
        return timerContent ?? <DefaultTimer />;
      case "notification":
        return <Notification />;
      case "music":
        return <MusicPlayer />;
      default:
        return idleContent ?? <DefaultIdle />;
    }
  })();

  const handleViewChange = (newView: View) => {
    if (view === newView) {
      return;
    }
    setInternalView(newView);
    onViewChange?.(newView);
  };

  return (
    <div className={cn("h-[200px] w-full max-w-80", className)}>
      <div className="relative flex h-full w-full flex-col justify-center">
        <IslandSurface
          className="mx-auto [--island-width:min(20rem,calc(100vw-2rem))]"
          contentKey={view}
          data-dynamic-island=""
          data-view={view}
          glow={{ palette: PALETTES.warm, press }}
          ref={surface}
        >
          {content}
        </IslandSurface>

        {showControls ? (
          <fieldset className="overlay-surface absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 justify-center gap-0.5 rounded-lg border border-border bg-popover p-1 text-popover-foreground">
            <legend className="sr-only">Island views</legend>
            {VIEWS.map(({ id, icon: Icon }) => (
              <button
                aria-label={id}
                aria-pressed={view === id}
                className="focus-ring state-transition relative grid size-10 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-card hover:text-popover-foreground aria-pressed:text-popover-foreground"
                key={id}
                onClick={(event) => {
                  playPress(event);
                  handleViewChange(id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && view !== "idle") {
                    event.stopPropagation();
                    handleViewChange("idle");
                  }
                }}
                type="button"
              >
                {view === id ? (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-card"
                    layoutId={shouldReduceMotion ? undefined : selectionId}
                    transition={
                      shouldReduceMotion ? DURATION_INSTANT : spring.fast
                    }
                  />
                ) : null}
                <Icon aria-hidden="true" className="relative size-4" />
              </button>
            ))}
          </fieldset>
        ) : null}
      </div>
    </div>
  );
}

export { SplitActivity, type SplitActivityProps } from "./split-activity";
export { IslandTimerRuler, type IslandTimerRulerProps } from "./timer-ruler";
