"use client";

import { cn } from "@repo/smoothui-utils";
import { Pause, Play } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT } from "../../lib/animation";

const DEFAULT_SIZE = 96;
const DEFAULT_BARS = 24;
const RING_RADIUS = 46;
const RING_VIEWBOX = 100;
const RING_STROKE_WIDTH = 4;
const ROTATION_DEG_PER_MS = 360 / 15_000;
const SEEK_STEP = 0.05;
const BAR_MIN_SCALE = 0.2;
const BAR_MAX_SCALE = 1;
const BAR_BASE_DURATION = 0.6;
const BAR_DURATION_JITTER = 0.5;
const HASH_MULTIPLIER = 12.9898;
const HASH_SCALE = 43_758.5453;
const SPRING = { bounce: 0.1, duration: 0.25, type: "spring" as const };
const MOVEMENT_EASE: [number, number, number, number] = [
  0.645, 0.045, 0.355, 1,
];

export interface MusicToggleProps {
  /** Track artist, shown under the title */
  artist?: string;
  /** Number of waveform bars rendered next to the track info */
  bars?: number;
  /** Additional CSS classes */
  className?: string;
  /** Cover art image url shown inside the spinning record */
  cover?: string;
  /** Default playing state for uncontrolled usage */
  defaultPlaying?: boolean;
  /** Called whenever the playing state changes */
  onPlayingChange?: (playing: boolean) => void;
  /** Called when the seek slider is used to change progress */
  onSeek?: (progress: number) => void;
  /** Controlled playing state */
  playing?: boolean;
  /** Current playback progress, from 0 to 1 */
  progress?: number;
  /** Diameter of the record, in pixels */
  size?: number;
  /**
   * Audio source. When provided the component owns an `<audio>` element and
   * plays/pauses it. When omitted the component is purely visual and the
   * caller drives `playing` externally.
   */
  src?: string;
  /** Track title, shown above the artist and read by assistive tech */
  title?: string;
}

const hashUnit = (seed: number) => {
  const x = Math.sin(seed * HASH_MULTIPLIER) * HASH_SCALE;
  return x - Math.floor(x);
};

const clampUnit = (value: number) => Math.min(1, Math.max(0, value));

// The SVG starts at twelve o'clock and advances clockwise.
const ringPosition = (event: PointerEvent<HTMLDivElement>) => {
  const { left, top, width, height } =
    event.currentTarget.getBoundingClientRect();
  const x = event.clientX - left - width / 2;
  const y = event.clientY - top - height / 2;
  if (Math.hypot(x, y) < width / 5) {
    return null;
  }
  return (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
};

const useRingSeek = (onSeek: MusicToggleProps["onSeek"]) => {
  const [preview, setPreview] = useState<number | null>(null);
  const cancel = () => setPreview(null);
  const handlers = {
    onLostPointerCapture: cancel,
    onPointerCancel: cancel,
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!event.isPrimary || event.button !== 0) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      setPreview(ringPosition(event));
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        setPreview(ringPosition(event));
      }
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        return;
      }
      const position = ringPosition(event);
      cancel();
      if (position !== null) {
        onSeek?.(position);
      }
    },
  };
  return { handlers: onSeek ? handlers : undefined, preview };
};

const MusicToggle = ({
  playing: controlledPlaying,
  defaultPlaying = false,
  onPlayingChange,
  src,
  cover,
  title,
  artist,
  bars = DEFAULT_BARS,
  progress = 0,
  onSeek,
  size = DEFAULT_SIZE,
  className,
}: MusicToggleProps) => {
  const shouldReduceMotion = !!useReducedMotion();
  const audioRef = useRef<HTMLAudioElement>(null);
  const mountedRef = useRef(false);
  const rotation = useMotionValue(0);
  const { handlers, preview } = useRingSeek(onSeek);
  const position = clampUnit(preview ?? progress);
  const percentage = Math.round(position * 100);

  const [internalPlaying, setInternalPlaying] = useState(defaultPlaying);
  const isControlled = controlledPlaying !== undefined;
  const playing = isControlled ? controlledPlaying : internalPlaying;

  const handleToggle = useCallback(() => {
    const next = !playing;
    if (!isControlled) {
      setInternalPlaying(next);
    }
    onPlayingChange?.(next);
  }, [playing, isControlled, onPlayingChange]);

  useAnimationFrame((_, delta) => {
    if (!playing || shouldReduceMotion) {
      return;
    }
    rotation.set(rotation.get() + delta * ROTATION_DEG_PER_MS);
  });

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (playing) {
      audio.play().catch(() => {
        // Playback was blocked or interrupted; visual state stays in sync.
      });
    } else {
      audio.pause();
    }
  }, [playing]);

  const handleSeekKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onSeek) {
      return;
    }
    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        event.preventDefault();
        onSeek(clampUnit(progress + SEEK_STEP));
        break;
      case "ArrowLeft":
      case "ArrowDown":
        event.preventDefault();
        onSeek(clampUnit(progress - SEEK_STEP));
        break;
      case "Home":
        event.preventDefault();
        onSeek(0);
        break;
      case "End":
        event.preventDefault();
        onSeek(1);
        break;
      default:
        break;
    }
  };

  const circumference = 2 * Math.PI * RING_RADIUS;
  const label = [title, artist].filter(Boolean).join(" — ");
  const positionLabel = onSeek
    ? `Seek ${label || "track"}`
    : `Playback progress${label ? `: ${label}` : ""}`;
  const toggleLabel = `${playing ? "Pause" : "Play"}${label ? ` ${label}` : ""}`;

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div className="relative shrink-0" style={{ height: size, width: size }}>
        <div
          aria-label={positionLabel}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={percentage}
          aria-valuetext={`${percentage}%`}
          className={cn(
            "absolute inset-0 rounded-full",
            onSeek
              ? "focus-ring z-10 cursor-pointer touch-none select-none outline-none"
              : "pointer-events-none",
          )}
          onKeyDown={onSeek ? handleSeekKeyDown : undefined}
          role={onSeek ? "slider" : "progressbar"}
          tabIndex={onSeek ? 0 : undefined}
          {...handlers}
        >
          <svg
            aria-hidden="true"
            className="h-full w-full -rotate-90"
            viewBox={`0 0 ${RING_VIEWBOX} ${RING_VIEWBOX}`}
          >
            <circle
              className="text-foreground/10"
              cx="50"
              cy="50"
              fill="none"
              r={RING_RADIUS}
              stroke="currentColor"
              strokeWidth={RING_STROKE_WIDTH}
            />
            <motion.circle
              animate={{
                strokeDashoffset: circumference * (1 - position),
              }}
              className="text-brand"
              cx="50"
              cy="50"
              fill="none"
              initial={false}
              r={RING_RADIUS}
              stroke="currentColor"
              strokeDasharray={circumference}
              strokeLinecap="round"
              strokeWidth={RING_STROKE_WIDTH}
              transition={
                shouldReduceMotion || preview !== null
                  ? DURATION_INSTANT
                  : { duration: 0.25, ease: MOVEMENT_EASE }
              }
            />
          </svg>
        </div>

        <motion.div
          aria-hidden="true"
          className="absolute inset-[10%] overflow-hidden rounded-full border border-border bg-muted"
          style={{ rotate: rotation }}
        >
          {cover ? (
            <img alt="" className="h-full w-full object-cover" src={cover} />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-brand/40 to-brand/10" />
          )}
          <div className="absolute inset-[38%] rounded-full bg-background" />
        </motion.div>

        <button
          aria-label={toggleLabel}
          aria-pressed={playing}
          className="focus-ring -translate-1/2 absolute top-1/2 left-1/2 z-10 flex size-[max(1.5rem,24%)] items-center justify-center rounded-full bg-background text-foreground shadow-md outline-none pointer-coarse:after:absolute pointer-coarse:after:size-(--sui-control) focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          onClick={handleToggle}
          type="button"
        >
          <AnimatePresence initial={false} mode="wait">
            {playing ? (
              <motion.span
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, rotate: 0, scale: 1 }
                }
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, rotate: -45, scale: 0.6 }
                }
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotate: 45, scale: 0.6 }
                }
                key="pause"
                transition={shouldReduceMotion ? { duration: 0 } : SPRING}
              >
                <Pause className="size-4 fill-current" />
              </motion.span>
            ) : (
              <motion.span
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, rotate: 0, scale: 1 }
                }
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, rotate: 45, scale: 0.6 }
                }
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotate: -45, scale: 0.6 }
                }
                key="play"
                transition={shouldReduceMotion ? { duration: 0 } : SPRING}
              >
                <Play className="size-4 fill-current" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        {title || artist ? (
          <div className="flex flex-col">
            {title ? (
              <span className="font-medium text-foreground text-sm">
                {title}
              </span>
            ) : null}
            {artist ? (
              <span className="text-muted-foreground text-xs">{artist}</span>
            ) : null}
          </div>
        ) : null}
        <div aria-hidden="true" className="flex h-5 items-end gap-[2px]">
          {Array.from({ length: bars }).map((_, index) => {
            const heightSeed = hashUnit(index);
            const durationSeed = hashUnit(index + 0.5);
            const delaySeed = hashUnit(index + 0.25);
            const minScale = BAR_MIN_SCALE + heightSeed * 0.15;
            const maxScale = BAR_MAX_SCALE - (1 - heightSeed) * 0.3;
            const duration =
              BAR_BASE_DURATION + durationSeed * BAR_DURATION_JITTER;
            const delay = delaySeed * duration;
            const animate =
              playing && !shouldReduceMotion
                ? { scaleY: [minScale, maxScale, minScale] }
                : { scaleY: minScale };
            const transition =
              playing && !shouldReduceMotion
                ? {
                    delay,
                    duration,
                    ease: MOVEMENT_EASE,
                    repeat: Number.POSITIVE_INFINITY,
                    repeatType: "mirror" as const,
                  }
                : { duration: 0 };
            return (
              <motion.span
                animate={animate}
                className="w-[2px] rounded-full bg-foreground/70"
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-count, order-stable waveform bars
                key={index}
                style={{ height: "100%", transformOrigin: "bottom" }}
                transition={transition}
              />
            );
          })}
        </div>
      </div>

      {src ? (
        <audio ref={audioRef} src={src}>
          <track kind="captions" />
        </audio>
      ) : null}
    </div>
  );
};

export default MusicToggle;
