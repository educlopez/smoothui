"use client";
import { cn } from "@repo/smoothui-utils";
import { ArrowRight } from "lucide-react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type PointerEvent, useEffect, useId, useRef, useState } from "react";
import {
  DURATION,
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "../../lib/animation";

const THRESHOLD = 70;
const TEETH = 28;
const LIFE = Array.from({ length: TEETH + 1 }, (_, index) => {
  const offset = index % 2 ? "0.8%" : "0%";
  return { offset, y: `${(index * 100) / TEETH}%` };
});
const stubClip =
  "polygon(0 0, 100% 0, 100% 100%, " +
  [...LIFE]
    .reverse()
    .map(({ offset, y }) => `${offset} ${y}`)
    .join(", ") +
  ")";
const ticketClip =
  "polygon(0 0, " +
  LIFE.map(({ offset, y }) => `calc(100% - ${offset}) ${y}`).join(", ") +
  ", 0 100%)";
const EDGE_NOTCHES = {
  paper:
    "radial-gradient(circle at 100% 0, transparent 7px, black 7.7px), radial-gradient(circle at 100% 100%, transparent 7px, black 7.7px)",
  stub: "radial-gradient(circle at 0 0, transparent 7px, black 7.7px), radial-gradient(circle at 0 100%, transparent 7px, black 7.7px)",
};
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

function paperPose(pull: number, height: number, lift: number) {
  const zip = smooth((pull - 10) / 63);
  // The lower perforations keep the bottom hole pinned while the crack
  // travels down the seam. The gap increases only near separation.
  const pivot = height;
  const angle = 0.015 * smooth(pull / 22) + 0.116 * smooth(pull / 78);
  const gap = 14 * smooth((pull - 60) / 38);
  const c = Math.cos(angle);
  const sin = Math.sin(angle);
  const tx = pivot * sin + gap;
  const ty = pivot * (1 - c) + lift * (0.1 + zip * 0.25);
  return { c, sin, tx, ty, zip };
}

export interface PerforatedPassProps {
  className?: string;
  code: string;
  date: string;
  doors?: string;
  edition?: string;
  /** Issuer printed at the top of the ticket. */
  issuer?: string;
  onRedeem?: () => void;
  seat: string;
  seatLabel?: string;
  subtitle?: string;
  title: string;
  venue: string;
}

export default function PerforatedPass({
  issuer,
  title,
  subtitle,
  date,
  doors,
  venue,
  seat,
  seatLabel,
  edition,
  code,
  className,
  onRedeem,
}: PerforatedPassProps) {
  const reduced = Boolean(useReducedMotion());
  const seamId = useId();
  const stub = useRef<HTMLButtonElement>(null);
  const [redeemed, setRedeemed] = useState(false);
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    distance: number;
  }>(null);
  const focusStamp = useRef(false);
  const pull = useMotionValue(0);
  const lift = useMotionValue(0);
  const height = useMotionValue(160);
  const lightX = useMotionValue(18);
  const lightY = useMotionValue(24);
  const foilX = useTransform(lightX, (value) => 6 + value * 0.87);
  const foil = useMotionTemplate`linear-gradient(112deg, var(--color-muted-foreground) 0%, var(--color-foreground) calc(${foilX}% - 22%), color-mix(in oklch, var(--color-foreground) 43%, var(--color-card)) calc(${foilX}% - 7%), var(--color-card) ${foilX}%, var(--color-muted-foreground) calc(${foilX}% + 9%), var(--color-foreground) calc(${foilX}% + 29%), var(--color-muted-foreground) 100%)`;
  const sheen = useMotionTemplate`radial-gradient(ellipse at ${lightX}% ${lightY}%, var(--color-foreground) 0%, transparent 52%)`;
  useEffect(() => {
    const el = stub.current;
    if (!el) {
      return;
    }
    const sync = () => height.set(el.offsetHeight || 160);
    const observer = new ResizeObserver(sync);
    sync();
    observer.observe(el);
    return () => observer.disconnect();
  }, [height]);
  const pose = useTransform(() =>
    paperPose(pull.get(), height.get(), lift.get()),
  );
  const transform = useTransform(
    pose,
    ({ c, sin, tx, ty }) => `matrix(${c},${sin},${-sin},${c},${tx},${ty})`,
  );
  const strain = useTransform(pull, (value) => smooth(value / 24));
  const crack = useTransform(pose, ({ zip }) => zip * 100);
  const seam = useTransform(() => {
    const h = height.get();
    const { c, sin, tx, ty, zip } = pose.get();
    const y = Math.max(0, zip * 100 - 6);
    const x0 = tx - sin * h * (y / 100);
    const x1 = tx - sin * h;
    const offsetY = (ty / h) * 100;
    return `M0,${y} Q${x0 * 0.48},${y - 2.8} ${x0},${y * c + offsetY} L${x1},${100 * c + offsetY} L0,100 Z`;
  });
  const redeem = (restoreFocus = false) => {
    if (redeemed) {
      return;
    }
    focusStamp.current = restoreFocus;
    setRedeemed(true);
    onRedeem?.();
    animate(
      pull,
      91,
      reduced
        ? DURATION_INSTANT
        : { duration: DURATION.complex, ease: EASE_OUT },
    );
    animate(lift, 3, reduced ? DURATION_INSTANT : SPRING_DEFAULT);
  };
  const finish = (
    event: PointerEvent<HTMLButtonElement>,
    cancelled = false,
  ) => {
    const start = drag.current;
    if (start?.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    setHolding(false);
    setArmed(false);
    if (!cancelled && start.distance >= THRESHOLD) {
      redeem();
    } else {
      animate(pull, 0, reduced ? DURATION_INSTANT : SPRING_DEFAULT);
      animate(lift, 0, reduced ? DURATION_INSTANT : SPRING_DEFAULT);
    }
  };

  let phase = holding ? "pulling" : "idle";
  if (armed) {
    phase = "ready";
  }
  if (redeemed) {
    phase = "redeemed";
  }
  return (
    <div
      className={cn(
        "@container relative flex w-full max-w-[31rem] items-stretch drop-shadow-lg",
        className,
      )}
      data-phase={phase}
      onPointerMove={(event) => {
        if (reduced || event.pointerType !== "mouse") {
          return;
        }
        const area = event.currentTarget.getBoundingClientRect();
        lightX.set(((event.clientX - area.left) / area.width) * 120 - 10);
        lightY.set(((event.clientY - area.top) / area.height) * 120 - 10);
      }}
    >
      <div
        className="relative flex @sm:min-h-48 min-h-36 min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-l-xl border border-border bg-card @sm:px-5 px-3 @sm:py-4 py-3 text-foreground"
        style={{
          clipPath: redeemed ? ticketClip : undefined,
          maskComposite: "intersect",
          maskImage: EDGE_NOTCHES.paper,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-1 -bottom-[.17em] select-none font-semibold text-[clamp(5rem,29cqw,10rem)] text-foreground/[.055] leading-none"
        >
          {edition ?? seat}
        </div>
        <div className="relative flex justify-between gap-2 font-mono @sm:text-[0.67rem] text-[0.57rem] text-muted-foreground">
          <p className="truncate">{issuer ?? "Event pass"}</p>
          <p className="shrink-0">No. {code}</p>
        </div>
        <div className="relative mt-2 pb-2">
          <motion.p
            className="bg-clip-text font-medium text-[clamp(1.5rem,8.6cqw,2.9rem)] text-transparent leading-none tracking-tight"
            style={{ backgroundImage: foil }}
          >
            {title}
          </motion.p>
          {Boolean(subtitle) && (
            <p className="mt-1.5 max-w-48 text-pretty text-muted-foreground text-xs">
              {subtitle}
            </p>
          )}
        </div>
        <dl className="relative mt-2 flex @sm:gap-4 gap-2 @sm:text-xs text-[0.6rem]">
          <div className="shrink-0">
            <dt className="text-muted-foreground">When</dt>
            <dd className="font-medium">{date}</dd>
          </div>
          {doors ? (
            <div className="shrink-0">
              <dt className="text-muted-foreground">Doors</dt>
              <dd className="font-medium">{doors}</dd>
            </div>
          ) : null}
          <div className="min-w-0">
            <dt className="text-muted-foreground">Where</dt>
            <dd className="truncate font-medium">{venue}</dd>
          </div>
        </dl>
        {Boolean(redeemed) && (
          <motion.span
            animate={{ opacity: 1, rotate: -11, scale: 1 }}
            className="absolute right-4 bottom-[34%] rounded-xs border-2 border-foreground/55 bg-transparent px-1.5 py-0.5 font-medium font-mono text-foreground text-xs uppercase tracking-wide outline outline-foreground/30 outline-offset-2"
            initial={reduced ? false : { opacity: 0, rotate: -15, scale: 1.24 }}
            role="status"
            tabIndex={-1}
            ref={(stamp) => {
              if (stamp && focusStamp.current) {
                focusStamp.current = false;
                stamp.focus({ preventScroll: true });
              }
            }}
            transition={
              reduced
                ? DURATION_INSTANT
                : {
                    delay: DURATION.fast,
                    duration: DURATION.fast,
                    ease: EASE_OUT,
                  }
            }
          >
            Admitted
          </motion.span>
        )}
      </div>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[29%] z-10 w-3 border-card/70 border-r bg-blend-multiply"
        style={{ backgroundImage: foil, opacity: 0.22 }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2 right-[29%] z-10 w-1 border-foreground/30 border-r border-dotted"
      />
      {!redeemed && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[71%] h-full w-14 overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 56 100"
        >
          <defs>
            <linearGradient id={seamId}>
              <stop className="[stop-color:var(--color-card)]" offset="0" />
              <stop
                className="[stop-color:var(--color-muted-foreground)]"
                offset=".72"
              />
              <stop className="[stop-color:var(--color-card)]" offset="1" />
            </linearGradient>
            <clipPath id={`${seamId}-crack`}>
              <motion.rect height={crack} width="6" x="-4" />
            </clipPath>
          </defs>
          <motion.path
            d={seam}
            fill={`url(#${seamId})`}
            style={{ opacity: strain }}
            data-paper-fold=""
          />
          <path
            clipPath={`url(#${seamId}-crack)`}
            d={LIFE.map((_tooth, index) => {
              const y = index * (100 / TEETH);
              return `M0,${y} l${index % 2 ? 1.9 : 1.15},.72`;
            }).join(" ")}
            className="fill-none stroke-muted-foreground/80"
            strokeLinecap="round"
            strokeWidth=".5"
          />
        </svg>
      )}
      <div className="relative w-[29%] shrink-0" inert={redeemed}>
        <motion.button
          aria-label="Redeem ticket"
          className="dark focus-ring relative flex h-full w-full cursor-grab touch-none select-none flex-col items-start justify-between overflow-hidden rounded-r-xl border border-border bg-background p-2.5 @sm:px-4 @sm:py-4 text-left text-foreground outline-none focus-visible:ring-inset active:cursor-grabbing"
          onClick={(event) => {
            if (event.detail === 0) {
              redeem(true);
            }
          }}
          onLostPointerCapture={(event) => finish(event, true)}
          onPointerCancel={(event) => finish(event, true)}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0 || redeemed) {
              return;
            }
            pull.stop();
            lift.stop();
            drag.current = {
              distance: 0,
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
            setHolding(true);
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (start?.id !== event.pointerId) {
              return;
            }
            const delta = Math.max(0, event.clientX - start.x);
            const vertical = event.clientY - start.y;
            start.distance =
              delta + Math.min(delta * 0.12, Math.abs(vertical) * 0.17);
            if (!reduced) {
              pull.set(Math.min(110, delta + Math.abs(vertical) * 0.28));
              lift.set(Math.min(14, Math.max(-14, vertical * 0.13)));
            }
            setArmed(start.distance >= THRESHOLD);
          }}
          onPointerUp={(event) => finish(event)}
          ref={stub}
          data-paper-stub=""
          style={{
            clipPath: redeemed ? stubClip : undefined,
            maskComposite: "intersect",
            maskImage: EDGE_NOTCHES.stub,
            transform,
            transformOrigin: "0 0",
          }}
          type="button"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1 border-background/50 border-l border-dashed bg-linear-to-r from-background/20 to-transparent"
          />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{ backgroundImage: sheen }}
          />
          <span className="relative block font-mono text-[0.57rem] uppercase tracking-[0.16em] opacity-75">
            Admit one
          </span>
          <span className="relative block">
            <motion.span
              className="block bg-clip-text font-mono text-[clamp(1.6rem,9cqw,3.8rem)] text-transparent tabular-nums leading-none tracking-tighter"
              style={{
                backgroundColor: "var(--color-muted-foreground)",
                backgroundImage: sheen,
              }}
            >
              {seat}
            </motion.span>
            {seatLabel ? (
              <span className="mt-1 block whitespace-nowrap text-[clamp(0.45rem,1.7cqw,0.68rem)] text-muted-foreground">
                {seatLabel}
              </span>
            ) : null}
          </span>
          <span className="relative block w-full">
            <span
              aria-hidden="true"
              className="block h-4 w-full opacity-75"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg,currentColor 0 1px, transparent 1px 3px,currentColor 3px 5px, transparent 5px 6px, currentColor 6px 6.5px, transparent 6.5px 8px)",
              }}
            />
            <span
              className={cn(
                "mt-1 flex items-center gap-1 text-nowrap @sm:text-[0.65rem] text-[0.54rem] opacity-75",
                redeemed && "invisible",
              )}
            >
              Tear to enter <ArrowRight aria-hidden="true" size={11} />
            </span>
          </span>
        </motion.button>
      </div>
    </div>
  );
}
