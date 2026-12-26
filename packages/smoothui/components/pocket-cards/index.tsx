"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUpRight, Wallet } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type CSSProperties, useId, useRef, useState } from "react";
import { useHoverCapable } from "../../hooks/use-hover-capable";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface PocketCard {
  balance: string;
  color: string;
  digits: string;
  id: string;
  ink: string;
  title: string;
}

export interface PocketCardsProps {
  cards: readonly PocketCard[];
  className?: string;
  onSelect?: (card: PocketCard) => void;
}

const pocketShape =
  "M0 21Q0 0 21 0H107C120 0 123 22 140 22S160 0 173 0H259Q280 0 280 21V119Q280 140 259 140H21Q0 140 0 119Z";
const seam = "M10 15V117Q10 130 23 130H257Q270 130 270 117V15";

export default function PocketCards({
  cards,
  className,
  onSelect,
}: PocketCardsProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [engaged, setEngaged] = useState(false);
  const [focus, setFocus] = useState(false);
  const wallet = useRef<HTMLElement>(null);
  const canHover = useHoverCapable();
  useOutsidePress(wallet, picked !== null, () => setPicked(null));
  const reduced = useReducedMotion();
  const id = useId();
  const expanded = engaged || focus;
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.3, ease: EASE_OUT };
  const display = cards.slice(0, 4);
  // WebKit can hit the next card at its border. Reserve 40px plus that edge.
  const fan = !canHover && picked === null;
  const edge = 41;
  const front = display.length === 4 ? edge * 3 : 88;
  return (
    <section
      aria-label="Wallet"
      ref={wallet}
      className={cn(
        "relative h-[18rem] w-full max-w-[18rem] overflow-hidden rounded-b-2xl",
        display.length === 4 && "pointer-coarse:h-82",
        className,
      )}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocus(false);
          setPicked(null);
        }
      }}
      onFocus={() => setFocus(true)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          setEngaged(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") {
          return;
        }
        setEngaged(false);
        setPicked(null);
      }}
    >
      {display.map((card, i) => {
        const selected = picked === card.id;
        const stack = display.length - 1 - i;
        const restingY = fan
          ? front - stack * edge
          : 134 - stack * (expanded ? 28 : 25);
        const y = selected ? 0 : restingY;
        return (
          <motion.button
            aria-expanded={selected}
            aria-label={`${card.title}, ending in ${card.digits}`}
            animate={{ y }}
            className="focus-ring absolute inset-x-3 top-4 h-36 cursor-pointer overflow-hidden rounded-xl border border-foreground/10 px-3 text-left outline-none"
            data-pocket-card={card.id}
            initial={false}
            key={card.id}
            onClick={() => {
              if (selected) {
                onSelect?.(card);
                setPicked(null);
              } else {
                setPicked(card.id);
              }
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) {
                setPicked(card.id);
              }
            }}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && expanded) {
                setPicked(card.id);
              }
            }}
            style={
              {
                "--pocket-fill": card.color,
                "--pocket-ink": card.ink,
                background:
                  "linear-gradient(145deg, color-mix(in oklch, var(--pocket-fill), var(--pocket-ink) 10%), var(--pocket-fill) 55%)",
                color: card.ink,
                zIndex: selected ? 10 : i + 1,
              } as CSSProperties
            }
            transition={transition}
            type="button"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] border-foreground/10 border-t border-b-2 opacity-40 [background:repeating-linear-gradient(99deg,transparent_0_2px,color-mix(in_oklch,var(--pocket-ink)_10%,transparent)_3px,transparent_4px_6px)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] [background:linear-gradient(142deg,transparent_22%,color-mix(in_oklch,var(--pocket-ink)_12%,transparent)_35%,transparent_62%)]"
            />
            <div className="absolute inset-x-3 top-1.5 flex justify-between gap-2 text-xs">
              <span>{card.title}</span>
              <span className="font-mono text-[0.63rem]">
                •••• {card.digits}
              </span>
            </div>
            <motion.div
              animate={{ opacity: selected ? 1 : 0 }}
              aria-hidden={!selected}
              className="absolute inset-x-3 bottom-4"
              initial={false}
              transition={transition}
            >
              <span className="text-xs opacity-85">Balance</span>
              <div className="flex items-end justify-between gap-1">
                <span className="font-semibold text-2xl tabular-nums tracking-tight">
                  {card.balance}
                </span>
                {onSelect ? (
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                ) : null}
              </div>
            </motion.div>
          </motion.button>
        );
      })}
      <div
        aria-hidden="true"
        className="dark pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[8.8rem] overflow-hidden rounded-b-2xl text-foreground"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full text-card"
          preserveAspectRatio="none"
          viewBox="0 0 280 140"
        >
          <defs>
            <linearGradient id={`${id}-leather`} x1="0" x2="0.88" y1="0" y2="1">
              <stop className="[stop-color:var(--color-smooth-300)]" />
              <stop
                offset=".23"
                className="[stop-color:var(--color-smooth-200)]"
              />
              <stop offset=".72" stopColor="currentColor" />
              <stop
                offset="1"
                className="[stop-color:var(--color-background)]"
              />
            </linearGradient>
            <linearGradient id={`${id}-lip`} x2="0" y2="1">
              <stop stopColor="var(--color-foreground)" stopOpacity=".33" />
              <stop
                offset=".5"
                stopColor="var(--color-foreground)"
                stopOpacity=".04"
              />
              <stop offset="1" stopColor="var(--color-background)" />
            </linearGradient>
            <clipPath id={`${id}-skin`}>
              <path d={pocketShape} />
            </clipPath>
            <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
              <feTurbulence
                baseFrequency=".69 .85"
                numOctaves="3"
                seed="12"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncR type="linear" slope="1.8" intercept="-.36" />
                <feFuncG type="linear" slope="1.8" intercept="-.36" />
                <feFuncB type="linear" slope="1.8" intercept="-.36" />
              </feComponentTransfer>
            </filter>
            <filter id={`${id}-pebble`} x="0" y="0" width="100%" height="100%">
              <feTurbulence
                baseFrequency=".24 .4"
                numOctaves="2"
                seed="27"
                stitchTiles="stitch"
              />
              <feDiffuseLighting
                lightingColor="var(--color-foreground)"
                surfaceScale="1.8"
                diffuseConstant=".82"
              >
                <feDistantLight azimuth="235" elevation="36" />
              </feDiffuseLighting>
            </filter>
          </defs>
          <path d={pocketShape} fill={`url(#${id}-leather)`} />
          <g clipPath={`url(#${id}-skin)`}>
            <rect
              width="280"
              height="140"
              filter={`url(#${id}-pebble)`}
              opacity=".25"
              style={{ mixBlendMode: "soft-light" }}
            />
            <rect
              width="280"
              height="140"
              filter={`url(#${id}-grain)`}
              opacity=".16"
              style={{ mixBlendMode: "overlay" }}
            />
          </g>
          <path
            d={pocketShape}
            fill="none"
            stroke={`url(#${id}-lip)`}
            strokeWidth="2"
          />
          <path
            d="M4 23Q4 4 22 4H106C117 4 122 25 140 25S163 4 174 4H258Q276 4 276 23V118Q276 136 258 136H22Q4 136 4 118Z"
            fill="none"
            stroke="var(--color-background)"
            strokeOpacity=".7"
            strokeWidth="1.35"
          />
          <path
            d={seam}
            fill="none"
            stroke="var(--color-background)"
            strokeOpacity=".78"
            strokeWidth="2"
          />
          <path
            d={seam}
            fill="none"
            stroke="var(--color-foreground)"
            strokeOpacity=".42"
            strokeDasharray="3.3 2.8"
            strokeLinecap="round"
            strokeWidth=".94"
          />
        </svg>
        <span className="absolute bottom-4 left-4 flex items-center gap-2 text-xs">
          <Wallet className="size-4" /> Wallet
        </span>
      </div>
    </section>
  );
}
