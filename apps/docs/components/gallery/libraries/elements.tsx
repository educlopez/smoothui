"use client";
import ElementFlow, {
  ElementTransition,
  type Material,
} from "@repo/smoothui/components/element-flow";
import { ArrowDown, ArrowUp, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

const button =
  "focus-ring state-transition grid size-11 shrink-0 place-items-center rounded-full bg-card text-foreground shadow-sm outline-none hover:bg-muted";

function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function FocusTimer({
  material,
  compact = false,
}: {
  material: Material;
  compact?: boolean;
}) {
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(1500);
  const [deadline, setDeadline] = useState<number | null>(null);
  const running = deadline !== null;
  useEffect(() => {
    if (deadline === null) {
      return;
    }
    const update = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) {
        setDeadline(null);
      }
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [deadline]);
  function reset() {
    setDeadline(null);
    setSeconds(minutes * 60);
  }
  function toggle() {
    if (running) {
      setDeadline(null);
      return;
    }
    const duration = seconds || minutes * 60;
    setSeconds(duration);
    setDeadline(Date.now() + duration * 1000);
  }

  const percent = seconds / 36;
  const timer = (
    <span
      role="timer"
      className="font-medium text-5xl tabular-nums tracking-tighter"
    >
      {clock(seconds)}
    </span>
  );
  const icon = running ? (
    <Pause fill="currentColor" size={18} aria-hidden="true" />
  ) : (
    <Play fill="currentColor" size={18} aria-hidden="true" />
  );
  const label = running ? "Pause timer" : "Start timer";
  const range = (
    <input
      aria-label="Focus minutes"
      aria-valuetext={`${minutes} minutes`}
      className={
        compact
          ? "focus-ring h-11 min-w-0 flex-1 cursor-pointer rounded-xl accent-foreground outline-none"
          : "absolute inset-0 size-full cursor-ns-resize appearance-none bg-transparent [direction:rtl] [writing-mode:vertical-lr] disabled:cursor-default disabled:opacity-0 [&::-moz-range-thumb]:h-1 [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-on-brand [&::-webkit-slider-thumb]:h-1 [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-on-brand [&::-webkit-slider-thumb]:shadow-md"
      }
      type="range"
      min={1}
      max={60}
      value={minutes}
      disabled={running}
      onChange={(event) => {
        const n = event.currentTarget.valueAsNumber;
        setMinutes(n);
        setSeconds(n * 60);
      }}
    />
  );
  const resetButton = (
    <button
      className={button}
      type="button"
      aria-label="Reset timer"
      onClick={reset}
    >
      <RotateCcw size={16} aria-hidden="true" />
    </button>
  );
  return (
    <div className="flex h-80 w-full items-center justify-center gap-6 overflow-hidden rounded-2xl border border-border bg-muted/50">
      {compact ? (
        <div className="flex w-64 max-w-[90%] flex-col gap-5">
          <button
            className="focus-ring relative isolate inline-flex h-20 items-center justify-center overflow-hidden rounded-full shadow-lg outline-none"
            type="button"
            onClick={toggle}
            aria-label={label}
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-smooth-600 brightness-[.18]"
            />
            <ElementFlow
              material={material}
              direction="right"
              value={percent}
            />
            <span className="relative flex items-center gap-2 rounded-full bg-card px-4 py-2 font-medium text-sm tabular-nums">
              {icon}
              {clock(seconds)}
            </span>
          </button>
          <div className="flex items-center gap-3">
            {range}
            {resetButton}
          </div>
        </div>
      ) : (
        <>
          <div className="relative isolate h-56 w-24 overflow-hidden rounded-3xl shadow-md ring-4 ring-card has-focus-visible:ring-4 has-focus-visible:ring-ring">
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-smooth-600 brightness-[.18]"
            />
            <ElementFlow material={material} value={percent} />
            <span
              aria-hidden="true"
              className="absolute inset-y-2 left-2 flex flex-col justify-between"
            >
              {[60, 50, 40, 30, 20, 10, 0].map((tick) => (
                <span
                  key={tick}
                  className={
                    tick % 30 === 0
                      ? "h-px w-3 bg-on-brand/80"
                      : "h-px w-1.5 bg-on-brand/40"
                  }
                />
              ))}
            </span>
            {range}
          </div>
          <div className="flex flex-col gap-2">
            <span role="status" className="text-muted-foreground text-sm">
              {seconds === 0 ? "Time’s up" : "Focus"}
            </span>
            {timer}
            <div className="mt-3 flex gap-2">
              <button
                className="focus-ring state-transition grid size-11 place-items-center rounded-full bg-foreground text-background shadow-sm outline-none hover:bg-foreground/85"
                type="button"
                aria-label={label}
                onClick={toggle}
              >
                {icon}
              </button>
              {resetButton}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

interface Photo {
  alt: string;
  src: string;
}
function Print({ photo }: { photo: Photo }) {
  return (
    <svg className="size-full" role="img" aria-label={photo.alt}>
      <image
        href={photo.src}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
      />
    </svg>
  );
}

export function PhotoSwitch({
  material,
  first,
  second,
  playbackRate = 1,
}: {
  material: Material;
  first: Photo;
  second: Photo;
  playbackRate?: number;
}) {
  const [next, setNext] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={next}
      aria-label="Switch photograph"
      onClick={() => setNext(!next)}
      className="focus-ring relative block h-80 w-full overflow-hidden rounded-2xl outline-none focus-visible:ring-inset"
    >
      <ElementTransition
        active={next}
        material={material}
        playbackRate={playbackRate}
        className="size-full grid-rows-1"
        before={<Print photo={first} />}
        after={<Print photo={second} />}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4"
      >
        <span className="flex gap-1 rounded-full bg-card/90 p-2 shadow-sm backdrop-blur-md">
          <span
            className={
              next
                ? "size-1.5 rounded-full bg-foreground/30"
                : "size-1.5 rounded-full bg-foreground"
            }
          />
          <span
            className={
              next
                ? "size-1.5 rounded-full bg-foreground"
                : "size-1.5 rounded-full bg-foreground/30"
            }
          />
        </span>
        <span className="grid size-10 place-items-center rounded-full bg-card/90 shadow-sm backdrop-blur-md">
          {next ? (
            <ArrowDown size={16} aria-hidden="true" />
          ) : (
            <ArrowUp size={16} aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  );
}
