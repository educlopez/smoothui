"use client";

import { useSoundToggle } from "@docs/components/sound-provider";
import {
  PALETTES,
  type Press,
  PressGlow,
  pressFrom,
} from "@repo/smoothui/components/dynamic-island/press-glow";
import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import {
  AnimatePresence,
  motion,
  type Transition,
  useReducedMotion,
} from "motion/react";
import Image from "next/image";
import { useTheme } from "next-themes";
import {
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { EASE_OUT, LABEL } from "./styles";
import { Tile } from "./tile";
import { Waveform } from "./waveform";

const NAV = {
  dark: "Dark",
  disableSound: "Disable sound",
  enableSound: "Enable sound",
  light: "Light",
  sound: "Sound",
  soundOff: "Off",
  soundOn: "On",
  theme: "Theme",
};
const label = (key: keyof typeof NAV) => NAV[key];
const subscribeToMount = () => () => undefined;
const isMounted = () => true;
const isServer = () => false;

export interface NowPlaying {
  albumImageUrl?: string;
  artist?: string;
  isPlaying: boolean;
  songUrl?: string;
  title?: string;
}

/** The theme and sound views; tapping flips them back. */
const TOGGLE =
  "relative flex items-center gap-3 overflow-hidden rounded-xs py-1.5 pr-3 pl-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** A spring for things that flip: quick, with a small overshoot. */
const FLIP: Transition = { bounce: 0.35, type: "spring", visualDuration: 0.45 };

/** Slides a value up into place, for "On" turning into "Off". */
function Value({ children, id }: { children: ReactNode; id: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative block overflow-hidden">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
          className="block font-medium text-sm leading-tight"
          exit={
            reduce
              ? { opacity: 0 }
              : { filter: "blur(3px)", opacity: 0, y: -12 }
          }
          initial={
            reduce ? { opacity: 0 } : { filter: "blur(3px)", opacity: 0, y: 12 }
          }
          key={id}
          transition={reduce ? { duration: 0 } : FLIP}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The last press on a view, so its shader light plays from that point. */
function usePress() {
  const [press, setPress] = useState<Press | null>(null);
  const count = useRef(0);
  const onPress = (event: React.MouseEvent<HTMLElement>) => {
    count.current += 1;
    setPress(pressFrom(event, count.current));
  };
  return [press, onPress] as const;
}

/** Counts real changes of a value (not the first render), for ripples. */
function useFlips(value: boolean) {
  const first = useRef(value);
  const [flips, setFlips] = useState(0);
  useEffect(() => {
    if (first.current !== value) {
      first.current = value;
      setFlips((count) => count + 1);
    }
  }, [value]);
  return flips;
}

const SKY_STARS = [
  { id: "a", x: 9, y: 7 },
  { id: "b", x: 24, y: 5 },
  { id: "c", x: 40, y: 13 },
  { id: "d", x: 17, y: 15 },
] as const;
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** Where the horizon sits in the 48 x 36 drawing. */
const HORIZON = 27;

/**
 * Day and night as a line drawing over a horizon: switch to dark and the
 * sun sinks below the line while the moon climbs and the stars come out.
 * The sun is drawn in the brand orange, the moon in the pink.
 */
function Sky({ dark }: { dark: boolean }) {
  const reduce = useReducedMotion();
  const clipId = useId();
  const spring = reduce ? { duration: 0 } : FLIP;
  return (
    <Tile className="h-9 w-12">
      <svg
        aria-hidden="true"
        className="h-9 w-12"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={1.5}
        viewBox="0 0 48 36"
      >
        <defs>
          <clipPath id={clipId}>
            <rect height={HORIZON} width="48" x="0" y="0" />
          </clipPath>
        </defs>
        {SKY_STARS.map((star, index) => (
          <motion.circle
            animate={dark ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
            cx={star.x}
            cy={star.y}
            fill="currentColor"
            initial={false}
            key={star.id}
            r={0.9}
            stroke="none"
            transition={
              reduce
                ? { duration: 0 }
                : { delay: dark ? 0.25 + index * 0.08 : 0, ...FLIP }
            }
          />
        ))}
        <g clipPath={`url(#${clipId})`}>
          {/* Sun: high on the left by day, below the horizon at night. */}
          <motion.g
            animate={dark ? { y: 22 } : { y: 0 }}
            className="text-brand"
            initial={false}
            transition={spring}
          >
            <circle cx="15" cy="13" r="4" />
            <g className="origin-[15px_13px] motion-safe:animate-[spin_14s_linear_infinite]">
              {RAYS.map((angle) => (
                <line
                  key={angle}
                  transform={`rotate(${angle} 15 13)`}
                  x1="15"
                  x2="15"
                  y1="6.2"
                  y2="4.6"
                />
              ))}
            </g>
          </motion.g>
          {/* Moon: climbs on the right as the sun goes down. */}
          <motion.path
            animate={dark ? { rotate: 0, y: 0 } : { rotate: -30, y: 22 }}
            className="text-pink"
            d="M35 6.5a5.5 5.5 0 1 0 5 7.8 4.4 4.4 0 0 1-5-7.8Z"
            initial={false}
            style={{ originX: "35px", originY: "11px" }}
            transition={
              reduce ? { duration: 0 } : { ...FLIP, delay: dark ? 0.08 : 0 }
            }
          />
        </g>
        <g className="text-foreground/70">
          <line x1="4" x2="44" y1={HORIZON} y2={HORIZON} />
          <line
            opacity={0.5}
            x1="10"
            x2="38"
            y1={HORIZON + 4}
            y2={HORIZON + 4}
          />
        </g>
      </svg>
    </Tile>
  );
}

export function ThemeView() {
  const t = label;
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeToMount, isMounted, isServer);
  const toggle = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  const dark = mounted && resolvedTheme === "dark";
  const [press, onPress] = usePress();
  return (
    <motion.button
      aria-label={`${t("theme")}: ${dark ? t("dark") : t("light")}`}
      aria-pressed={dark}
      className={TOGGLE}
      onClick={(event) => {
        onPress(event);
        toggle();
      }}
      type="button"
      whileTap={{ scale: 0.97 }}
    >
      {/* The light of where it is going: cool into dark, warm into light. */}
      <PressGlow palette={dark ? PALETTES.night : PALETTES.day} press={press} />
      <Sky dark={dark} />
      <span className="relative flex flex-col">
        <span className={LABEL}>{t("theme")}</span>
        <Value id={dark ? "dark" : "light"}>
          {dark ? t("dark") : t("light")}
        </Value>
      </span>
    </motion.button>
  );
}

/**
 * A speaker whose waves draw out when sound comes on and retract when it
 * goes off, with a slash striking through it while muted.
 */
function Speaker({ on }: { on: boolean }) {
  const reduce = useReducedMotion();
  const draw = (delay: number): Transition =>
    reduce ? { duration: 0 } : { delay, duration: 0.32, ease: EASE_OUT };
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5Z" />
      <motion.path
        animate={
          on ? { opacity: 1, pathLength: 1 } : { opacity: 0, pathLength: 0 }
        }
        className="text-brand"
        d="M15 9a5 5 0 0 1 0 6"
        initial={false}
        transition={draw(on ? 0.05 : 0.1)}
      />
      <motion.path
        animate={
          on ? { opacity: 1, pathLength: 1 } : { opacity: 0, pathLength: 0 }
        }
        className="text-brand"
        d="M18.4 5.6a9 9 0 0 1 0 12.8"
        initial={false}
        transition={draw(on ? 0.15 : 0)}
      />
      <motion.path
        animate={
          on ? { opacity: 0, pathLength: 0 } : { opacity: 1, pathLength: 1 }
        }
        d="m16 9 6 6"
        initial={false}
        transition={draw(on ? 0 : 0.18)}
      />
      <motion.path
        animate={
          on ? { opacity: 0, pathLength: 0 } : { opacity: 1, pathLength: 1 }
        }
        d="m22 9-6 6"
        initial={false}
        transition={draw(on ? 0 : 0.26)}
      />
    </svg>
  );
}

export function SoundView() {
  const t = label;
  const { enabled, setEnabled, suppressed } = useSoundToggle();
  const play = useInterfaceSound();
  const toggle = () => {
    setEnabled(!enabled);
    if (!(enabled || suppressed)) {
      play("toggle-on", { preview: true });
    }
  };
  const flips = useFlips(enabled);
  const reduce = useReducedMotion();
  const [press, onPress] = usePress();
  return (
    <motion.button
      aria-label={enabled ? t("disableSound") : t("enableSound")}
      aria-pressed={enabled}
      className={TOGGLE}
      data-sui-sound="off"
      onClick={(event) => {
        // Only turning sound on lights up; turning it off stays quiet.
        if (!enabled) {
          onPress(event);
        }
        toggle();
      }}
      type="button"
      whileTap={{ scale: 0.97 }}
    >
      <PressGlow palette={PALETTES.warm} press={press} />
      <Tile
        className={cn(
          "size-9 transition-opacity duration-300",
          !enabled && "opacity-60",
        )}
      >
        <motion.span
          animate={
            enabled && !reduce && flips > 0
              ? { scale: [1, 1.18, 1] }
              : { scale: 1 }
          }
          className="grid place-items-center"
          key={`speaker-${flips}`}
          transition={{ duration: 0.4, ease: EASE_OUT }}
        >
          <Speaker on={enabled} />
        </motion.span>
      </Tile>
      <span className="relative flex flex-col">
        <span className={LABEL}>{t("sound")}</span>
        <Value id={enabled ? "on" : "off"}>
          {enabled ? t("soundOn") : t("soundOff")}
        </Value>
      </span>
    </motion.button>
  );
}

function Cover({ className, song }: { className: string; song: NowPlaying }) {
  return song.albumImageUrl ? (
    <Image
      alt=""
      className={`image-outline shrink-0 rounded-xs object-cover ${className}`}
      height={40}
      src={song.albumImageUrl}
      width={40}
    />
  ) : (
    <span
      className={`shrink-0 rounded-xs bg-[var(--overlay-raised)] ${className}`}
    />
  );
}

/** The open song: cover, title and artist. */
export function SongView({ song }: { song: NowPlaying }) {
  const locale: string = "en";
  return (
    <div className="flex max-w-[min(20rem,calc(100vw-3rem))] items-center gap-3 py-1 pr-3 pl-1">
      <Cover className="size-11" song={song} />
      <span className="flex min-w-0 flex-col">
        <span className={`${LABEL} flex items-center gap-1.5`}>
          <Waveform className="h-2.5 w-5" playing />
          {locale === "en" ? "Playing now" : "Sonando ahora"}
        </span>
        <span className="truncate font-medium text-sm leading-tight">
          {song.title}
        </span>
        <span className="truncate text-muted-foreground text-xs leading-tight">
          {song.artist}
        </span>
      </span>
    </div>
  );
}
