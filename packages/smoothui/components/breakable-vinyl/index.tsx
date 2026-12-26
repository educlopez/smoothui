"use client";

import {
  createPeelSounds,
  getCanvasOffsetLimits,
  type Rasp,
  toFrame,
  useMaterialAudio,
} from "@repo/smoothui/components/peelable-sticker";
import { cn } from "@repo/smoothui-utils";
import {
  motion,
  type PanInfo,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createVinylSounds } from "./vinyl-sounds";

/**
 * Pieces you can pick up, throw and drop, shared by the About scrapbook and
 * the home widgets: the throw physics and the record in its sleeve.
 */
/**
 * Picked up: a little bigger, with a far, soft shadow pushed away from the
 * light (top left), like the stickers floating in the hand. Resting: the
 * same shadow at zero, so motion can tween between the two.
 */
export const LIFTED = {
  filter: "drop-shadow(5px 10px 14px rgb(0 0 0 / 0.16))",
  scale: 1.06,
} as const;
const RESTING_SHADOW = "drop-shadow(0px 0px 0px rgb(0 0 0 / 0))";
export const LIFT_SPRING = {
  bounce: 0.25,
  type: "spring",
  visualDuration: 0.3,
} as const;
export const RESTING = { filter: RESTING_SHADOW, scale: 1 } as const;
/** Landing after a drop or a throw: down with a clear little bounce. */
export const LAND = {
  bounce: 0.45,
  type: "spring",
  visualDuration: 0.35,
} as const;
/** Glide after a throw: distance is velocity x power, eased over ~0.2 s. */
/**
 * The glide decays exponentially and its tail lasts about a second, but
 * after this long less than 15 % of it is left: land then, while the last
 * few pixels finish under it.
 */
const LAND_AFTER_MS = 380;
const THROW = { power: 0.12, restDelta: 1, timeConstant: 200 } as const;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Release speed from a drag, in px/s. */
export const speedOf = (info: PanInfo) =>
  Math.hypot(info.velocity.x, info.velocity.y);

/**
 * Throw physics for a dragged piece. While held it stays lifted and leans
 * into the horizontal speed; let go and it glides on with its momentum,
 * keeps a little of the spin it was thrown with, and only lands (bounce,
 * sound, maybe a crack) once the glide has stopped.
 */
export function useThrow({
  onGrab,
  onLand,
  turn = 0,
}: {
  onGrab?: () => void;
  onLand?: (speed: number) => void;
  /** The angle (deg) it rests at; changing it springs the piece round. */
  turn?: number;
}) {
  const reduce = useReducedMotion();
  const [lifted, setLifted] = useState(false);
  const lean = useMotionValue(turn);
  const tilt = useSpring(lean, { damping: 20, stiffness: 260 });
  const rest = useRef(turn);

  useEffect(() => {
    rest.current = turn;
    lean.set(turn);
  }, [lean, turn]);
  const speed = useRef(0);
  const landed = useRef(true);

  const land = () => {
    if (landed.current) {
      return;
    }
    landed.current = true;
    setLifted(false);
    onLand?.(speed.current);
  };

  return {
    handlers: {
      dragMomentum: !reduce,
      dragTransition: THROW,
      onDrag: (_: PointerEvent, info: PanInfo) => {
        if (!reduce) {
          lean.set(rest.current + clamp(info.velocity.x * 0.01, -10, 10));
        }
      },
      onDragEnd: (_: PointerEvent, info: PanInfo) => {
        speed.current = speedOf(info);
        if (reduce) {
          land();
          return;
        }
        rest.current = clamp(rest.current + info.velocity.x * 0.006, -25, 25);
        lean.set(rest.current);
        setTimeout(land, LAND_AFTER_MS);
      },
      onDragStart: () => {
        landed.current = false;
        setLifted(true);
        onGrab?.();
      },
      onDragTransitionEnd: () => {
        if (!reduce) {
          land();
        }
      },
    },
    lifted,
    tilt,
  };
}

/** Release speed (px/s) that cracks the console screen. */
export const CRACK_SPEED = 2200;

/** Deterministic jitter, so the crack is the same on every render. */
export const jitter = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43_758.5453;
  return x - Math.floor(x);
};

/** Where the record cracks from, and the directions the cracks run (deg). */
const CRACK_ORIGIN: [number, number] = [54, 46];
const CRACK_ANGLES = [-28, 98, 214];

/** One crack line from the origin to past the rim, ragged along its way. */
const crackLine = (angle: number, seed: number): [number, number][] => {
  const a = (angle * Math.PI) / 180;
  const along: [number, number] = [Math.cos(a), Math.sin(a)];
  const across: [number, number] = [-along[1], along[0]];
  return [8, 18, 28, 38, 48, 60, 75].map((r, i) => {
    const off = (jitter(seed * 10 + i) - 0.5) * 5;
    return [
      CRACK_ORIGIN[0] + along[0] * r + across[0] * off,
      CRACK_ORIGIN[1] + along[1] * r + across[1] * off,
    ];
  });
};

/**
 * The three pieces of a broken record: each wedge runs out along one crack,
 * round the rim, and back in along the next, so neighbours share an edge.
 * Each one drifts a little away from the break and turns a touch.
 */
const SHARDS = CRACK_ANGLES.map((start, i) => {
  const end = CRACK_ANGLES[(i + 1) % CRACK_ANGLES.length] + (i === 2 ? 360 : 0);
  const out = crackLine(start, i + 1);
  const back = crackLine(end, ((i + 1) % 3) + 1).reverse();
  const rim: [number, number][] = [];
  for (let a = start + 12; a < end; a += 14) {
    const r = (a * Math.PI) / 180;
    rim.push([
      CRACK_ORIGIN[0] + Math.cos(r) * 80,
      CRACK_ORIGIN[1] + Math.sin(r) * 80,
    ]);
  }
  const points = [CRACK_ORIGIN, ...out, ...rim, ...back];
  const mid = (((start + end) / 2) * Math.PI) / 180;
  // Its middle, so a piece picked up turns about itself, not the record.
  const [cx, cy] = points.reduce(
    ([x, y], [px, py]) => [x + px / points.length, y + py / points.length],
    [0, 0],
  );
  return {
    centre: `${cx.toFixed(1)}% ${cy.toFixed(1)}%`,
    clip: `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`,
    push: [Math.cos(mid) * 4, Math.sin(mid) * 4] as [number, number],
    spin: (i - 1) * 4,
  };
});

/**
 * A record's face: black vinyl, fine grooves, three lighter track gaps, the
 * cover as the label with its spindle hole, a sheen that stays still while
 * the record turns, and a faint rim.
 */
function DiscFace({ cover, spinning }: { cover: string; spinning: boolean }) {
  return (
    <>
      <div
        className={cn(
          "absolute inset-0 rounded-full bg-[#0d0d0d]",
          spinning && "motion-safe:animate-[spin_6s_linear_infinite]",
        )}
        style={{
          backgroundImage: [
            "radial-gradient(circle, transparent 0 61%, rgb(255 255 255 / 0.07) 61.5% 62.5%, transparent 63% 73%, rgb(255 255 255 / 0.07) 73.5% 74.5%, transparent 75% 85%, rgb(255 255 255 / 0.07) 85.5% 86.5%, transparent 87%)",
            "repeating-radial-gradient(circle, rgb(255 255 255 / 0.035) 0 0.5px, transparent 0.5px 2.5px)",
          ].join(", "),
        }}
      >
        <span className="absolute inset-[31%] overflow-hidden rounded-full ring-2 ring-black/60">
          <img
            alt=""
            className="pointer-events-none absolute inset-0 size-full scale-125 object-cover"
            draggable={false}
            src={cover}
          />
          <span className="absolute inset-[44%] rounded-full bg-[#0d0d0d] ring-1 ring-white/20" />
        </span>
      </div>
      <span
        className="pointer-events-none absolute inset-0 rounded-full mix-blend-screen"
        style={{
          background:
            "conic-gradient(from 20deg, transparent 0deg, rgb(255 255 255 / 0.14) 18deg, transparent 42deg, transparent 180deg, rgb(255 255 255 / 0.1) 198deg, transparent 222deg)",
        }}
      />
      <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/10" />
    </>
  );
}

/** How far the disc sticks out of the sleeve at rest, as a share of it. */
const DISC_PEEK = 0.36;

function SleeveFace({ alt, cover }: { alt: string; cover: string }) {
  return (
    <>
      <img
        alt={alt}
        className="pointer-events-none absolute inset-0 size-full rounded-[6px] object-cover shadow-[0_1px_2px_rgb(0_0_0/0.14),0_6px_14px_-6px_rgb(0_0_0/0.3)]"
        draggable={false}
        src={cover}
      />
      {/* Gloss from the top left, shade toward the bottom right. */}
      <span className="pointer-events-none absolute inset-0 rounded-[6px] bg-gradient-to-br from-white/30 via-white/0 to-black/25 mix-blend-overlay" />
      {/* The open edge, where the record comes out. */}
      <span className="pointer-events-none absolute inset-y-0 right-0 w-[4%] rounded-r-[6px] bg-gradient-to-l from-black/30 to-transparent" />
      <span className="pointer-events-none absolute inset-0 rounded-[6px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),inset_0_1px_0_rgb(255_255_255/0.25)] ring-1 ring-black/15" />
    </>
  );
}

/** A read-only pose for interfaces where the gesture belongs to the caller. */
export function VinylPreview({
  className,
  cover,
  spinning = false,
}: {
  className?: string;
  cover: string;
  spinning?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative block aspect-square",
        className,
      )}
    >
      <span className="absolute inset-y-[3%] left-[35%] aspect-square rounded-full shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-1.5">
        <DiscFace cover={cover} spinning={spinning} />
      </span>
      <span className="absolute inset-0">
        <SleeveFace alt="" cover={cover} />
      </span>
    </span>
  );
}

/**
 * A record sleeve with its disc half out, built like the home's now-playing
 * card: grooves, track gaps and a cover label that turn, a sheen that stays
 * still, and a printed sleeve with gloss and an open edge.
 *
 * The disc lives in the sleeve: while inside it rides along when the sleeve
 * is dragged, and pulling it only slides it straight out along the sleeve,
 * with a paper rasp that follows the speed. Once it clears the mouth it
 * comes free with a flick and can go anywhere; the sleeve and the disc each
 * land with their own sound.
 */
export interface BreakableVinylProps {
  alt: string;
  /** Optional visible play area for the sleeve, disc and shards. */
  boundsRef?: RefObject<HTMLDivElement | null>;
  /** Size of the record; the sleeve is square. Defaults to the scrapbook's. */
  className?: string;
  cover: string;
  /** Share of the disc showing out of the sleeve at rest. */
  peek?: number;
  sound?: boolean;
  /** Whether the record turns: only the home's, while a song plays. */
  spinning?: boolean;
  /**
   * How the record lies (deg). It turns the sleeve itself, never a parent:
   * a rotated parent would make drags move along the wrong axes.
   */
  turn?: number;
}

export default function BreakableVinyl({
  alt,
  boundsRef,
  className,
  cover,
  peek = DISC_PEEK,
  spinning = false,
  sound = false,
  turn = 0,
}: BreakableVinylProps) {
  const output = useMaterialAudio(sound);
  const recordSounds = createVinylSounds(output);
  const { startRasp } = createPeelSounds(output);
  const removeDrag = useRef<(() => void) | null>(null);
  const landing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flight = useRef(0);
  const cancelFlight = useCallback(() => {
    cancelAnimationFrame(flight.current);
    if (landing.current !== null) {
      clearTimeout(landing.current);
      landing.current = null;
    }
  }, []);
  useEffect(
    () => () => {
      removeDrag.current?.();
      cancelFlight();
    },
    [cancelFlight],
  );

  const wrapRef = useRef<HTMLDivElement>(null);
  const sleeveX = useMotionValue(0);
  const sleeveY = useMotionValue(0);
  const discX = useMotionValue(0);
  const discY = useMotionValue(0);
  const discTurn = useMotionValue(turn);
  const slide = useRef(0);
  const freeRef = useRef(false);
  const [free, setFree] = useState(false);
  const [top, setTop] = useState<"disc" | "sleeve">("sleeve");
  const [carried, setCarried] = useState(false);
  const [broken, setBroken] = useState(false);
  const brokenRef = useRef(false);
  const reduce = useReducedMotion();
  const sleeve = useThrow({
    onGrab: recordSounds.playSleeveGrab,
    onLand: recordSounds.playSleeveDrop,
    turn,
  });

  /**
   * While it is inside, the disc rides with the sleeve: it sits on the
   * sleeve's own axis, turned with it, `slide` px further out than at rest.
   */
  const placeDisc = () => {
    if (freeRef.current) {
      return;
    }
    const width = wrapRef.current?.offsetWidth ?? 0;
    const home = width * peek * 0.94;
    const angle = (sleeve.tilt.get() * Math.PI) / 180;
    const reach = home + slide.current;
    discX.set(sleeveX.get() + reach * Math.cos(angle) - home);
    discY.set(sleeveY.get() + reach * Math.sin(angle));
    discTurn.set(sleeve.tilt.get());
  };
  const placeRef = useRef(placeDisc);
  placeRef.current = placeDisc;

  useEffect(() => {
    const sync = () => placeRef.current();
    sync();
    const offs = [
      sleeveX.on("change", sync),
      sleeveY.on("change", sync),
      sleeve.tilt.on("change", sync),
    ];
    return () => {
      for (const off of offs) {
        off();
      }
    };
  }, [sleeve.tilt, sleeveX, sleeveY]);

  const getDiscLimits = (wrap: HTMLDivElement) =>
    getCanvasOffsetLimits(
      wrap,
      boundsRef?.current,
      [wrap.offsetWidth * (0.5 + peek * 0.94), wrap.offsetHeight / 2],
      28,
    );

  const onDiscDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    // Broken, each piece moves on its own: a press on one still bubbles up
    // here, and must not carry the whole record along.
    if (event.button !== 0 || !wrap || brokenRef.current) {
      return;
    }
    removeDrag.current?.();
    cancelFlight();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (freeRef.current) {
      setTop("disc");
      setCarried(true);
    }
    let origin = toFrame(wrap, event.clientX, event.clientY);
    let from: [number, number] = [discX.get(), discY.get()];
    const startSlide = slide.current;
    const startedFree = freeRef.current;
    const startPosition = from;
    const limit = getDiscLimits(wrap);
    let last = { at: origin, t: performance.now() };
    let speed = 0;
    let velocity: [number, number] = [0, 0];
    let moved = false;
    let rasp: Rasp | null = null;

    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) {
        return;
      }
      if (e.buttons === 0) {
        up();
        return;
      }
      const at = toFrame(wrap, e.clientX, e.clientY);
      const now = performance.now();
      const dt = Math.max(1, now - last.t) / 1000;
      velocity = [
        velocity[0] * 0.4 + ((at[0] - last.at[0]) / dt) * 0.6,
        velocity[1] * 0.4 + ((at[1] - last.at[1]) / dt) * 0.6,
      ];
      speed = Math.hypot(...velocity);
      last = { at, t: now };
      moved = true;
      if (freeRef.current) {
        const [x, y] = limit(
          from[0] + at[0] - origin[0],
          from[1] + at[1] - origin[1],
        );
        discX.set(x);
        discY.set(y);
        return;
      }
      // Inside the sleeve the disc only travels along it, straight out:
      // the pull is measured along the sleeve's own axis. Travel until the
      // disc's back edge has cleared the sleeve's mouth.
      const out = wrap.offsetWidth * (0.98 - peek * 0.94);
      const angle = (sleeve.tilt.get() * Math.PI) / 180;
      const pulled =
        (at[0] - origin[0]) * Math.cos(angle) +
        (at[1] - origin[1]) * Math.sin(angle);
      const next = Math.min(out, Math.max(0, startSlide + pulled));
      rasp ??= startRasp();
      rasp?.update(speed);
      slide.current = next;
      placeDisc();
      if (next >= out) {
        rasp?.stop();
        rasp = null;
        freeRef.current = true;
        setFree(true);
        setTop("disc");
        setCarried(true);
        recordSounds.playDiscOut();
        recordSounds.playDiscClear();
        origin = at;
        from = [discX.get(), discY.get()];
      }
    };
    const detach = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      rasp?.stop();
      removeDrag.current = null;
    };
    const up = (e?: PointerEvent) => {
      if (e && e.pointerId !== event.pointerId) {
        return;
      }
      detach();
      // An interrupted touch is not a throw, even after a fast drag.
      if (e?.type === "pointercancel") {
        setCarried(false);
        setTop(top);
        if (startedFree) {
          discX.set(startPosition[0]);
          discY.set(startPosition[1]);
        } else {
          freeRef.current = false;
          setFree(false);
          slide.current = startSlide;
          placeDisc();
        }
        return;
      }
      const landed = () => {
        setCarried(false);
        if (!(moved && freeRef.current)) {
          return;
        }
        if (!brokenRef.current && speed > CRACK_SPEED) {
          brokenRef.current = true;
          setBroken(true);
          recordSounds.playDiscBreak();
        } else {
          recordSounds.playDiscDrop(speed);
        }
      };
      if (freeRef.current) {
        const [x, y] = limit(discX.get(), discY.get());
        discX.set(x);
        discY.set(y);
      }
      if (!(moved && freeRef.current) || reduce) {
        landed();
        return;
      }
      // Thrown: glide on with the release velocity, easing out the same way
      // as the dragged pieces' momentum, and land near the end.
      const start = performance.now();
      const launch: [number, number] = [discX.get(), discY.get()];
      const reach: [number, number] = [
        velocity[0] * THROW.power,
        velocity[1] * THROW.power,
      ];
      const glide = (now: number) => {
        const k = 1 - Math.exp(-(now - start) / THROW.timeConstant);
        const [x, y] = limit(
          launch[0] + reach[0] * k,
          launch[1] + reach[1] * k,
        );
        discX.set(x);
        discY.set(y);
        if (k < 0.995) {
          flight.current = requestAnimationFrame(glide);
        }
      };
      flight.current = requestAnimationFrame(glide);
      landing.current = setTimeout(landed, LAND_AFTER_MS);
    };
    removeDrag.current = detach;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const activateDisc = () => {
    if (brokenRef.current) {
      return;
    }
    if (freeRef.current) {
      brokenRef.current = true;
      setBroken(true);
      recordSounds.playDiscBreak();
      return;
    }
    const width = wrapRef.current?.offsetWidth ?? 0;
    slide.current = width * (0.98 - peek * 0.94);
    placeDisc();
    if (wrapRef.current) {
      const [x, y] = getDiscLimits(wrapRef.current)(discX.get(), discY.get());
      discX.set(x);
      discY.set(y);
    }
    freeRef.current = true;
    setFree(true);
    setTop("disc");
    recordSounds.playDiscOut();
  };

  const intactState = free ? "free" : "sleeved";
  const state = broken ? "broken" : intactState;
  return (
    <div
      className={cn(
        "pointer-events-none relative aspect-square",
        className ?? "w-[78%]",
      )}
      data-vinyl-state={state}
      ref={wrapRef}
    >
      <button
        className="focus-ring sr-only pointer-events-auto z-20 rounded-lg bg-card p-2 text-foreground outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:top-1 focus-visible:left-1"
        aria-disabled={broken}
        onClick={activateDisc}
        type="button"
      >
        {free ? "Break the record" : "Pull out the record"}
      </button>
      <motion.div
        aria-hidden="true"
        data-vinyl-disc=""
        className={cn(
          "absolute inset-y-[3%] touch-none rounded-full",
          // Broken, the record is only its pieces: each one is picked up
          // on its own.
          broken
            ? "pointer-events-none"
            : "pointer-events-auto cursor-grab shadow-[0_1px_2px_rgb(0_0_0/0.18),0_6px_14px_-6px_rgb(0_0_0/0.35)] active:cursor-grabbing",
        )}
        animate={carried ? LIFTED : RESTING}
        initial={false}
        onPointerDown={onDiscDown}
        style={{
          left: `${3 + peek * 94}%`,
          right: `${3 - peek * 94}%`,
          rotate: discTurn,
          x: discX,
          y: discY,
          zIndex: free && top === "disc" ? 2 : 0,
        }}
        transition={carried ? LIFT_SPRING : LAND}
      >
        {broken ? (
          SHARDS.map((shard) => (
            <Shard
              boundsRef={boundsRef}
              sounds={recordSounds}
              cover={cover}
              key={shard.clip}
              shard={shard}
            />
          ))
        ) : (
          <DiscFace cover={cover} spinning={spinning} />
        )}
      </motion.div>
      <motion.div
        className="pointer-events-auto relative size-full cursor-grab touch-none active:cursor-grabbing"
        animate={sleeve.lifted ? LIFTED : RESTING}
        drag
        dragConstraints={boundsRef}
        initial={false}
        onPointerDown={() => setTop("sleeve")}
        style={{
          rotate: sleeve.tilt,
          x: sleeveX,
          y: sleeveY,
          zIndex: 1,
        }}
        transition={sleeve.lifted ? LIFT_SPRING : LAND}
        {...sleeve.handlers}
      >
        <SleeveFace alt={alt} cover={cover} />
      </motion.div>
    </div>
  );
}

/**
 * One piece of a broken record. It drifts off the break when the record
 * snaps; then it can be picked up and thrown on its own, turning about its
 * own middle. Only the wedge itself takes the pointer (the clip-path also
 * clips hit testing), so each piece is grabbed where it is drawn.
 */
function Shard({
  boundsRef,
  cover,
  shard,
  sounds,
}: {
  boundsRef?: RefObject<HTMLDivElement | null>;
  cover: string;
  sounds: ReturnType<typeof createVinylSounds>;
  shard: (typeof SHARDS)[number];
}) {
  const thrown = useThrow({
    onGrab: sounds.playIconGrab,
    onLand: sounds.playIconDrop,
  });
  return (
    <motion.div
      animate={thrown.lifted ? LIFTED : RESTING}
      className="pointer-events-none absolute inset-0 touch-none"
      drag
      dragConstraints={boundsRef}
      initial={false}
      style={{ rotate: thrown.tilt, transformOrigin: shard.centre }}
      transition={thrown.lifted ? LIFT_SPRING : LAND}
      {...thrown.handlers}
    >
      <motion.div
        animate={{
          rotate: shard.spin,
          x: `${shard.push[0]}%`,
          y: `${shard.push[1]}%`,
        }}
        className="pointer-events-auto absolute inset-0 cursor-grab drop-shadow-[0_3px_4px_rgb(0_0_0/0.3)] active:cursor-grabbing"
        initial={{ rotate: 0, x: 0, y: 0 }}
        style={{ clipPath: shard.clip }}
        transition={LAND}
      >
        <DiscFace cover={cover} spinning={false} />
      </motion.div>
    </motion.div>
  );
}
