"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useMotionValueEvent, useTransform } from "motion/react";
import { useId, useRef } from "react";
import { EASE_OUT } from "../../lib/animation";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
import { useWordFlight } from "./flight";
import { RelayRoute } from "./route";

export interface WordRelayProps {
  after?: string;
  as?: "h1" | "h2" | "h3";
  before?: string;
  bridge?: string;
  className?: string;
  destination: string;
  onLand?: () => void;
  word: string;
}

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
type InkDrive = Pick<
  ReturnType<typeof useWordFlight>,
  "pullX" | "pullY" | "vx" | "vy"
>;

const channelByte = (value: number) => value.toString(16).padStart(2, "0");

// These bytes encode offsets, not paint: 128 is neutral for each axis.
const field = (axis: "x" | "y", stops: readonly number[]) => {
  const gradient = axis === "x" ? 'x2="0%" y2="100%"' : 'x2="100%" y2="0%"';
  const colors = stops
    .map((offset, i) => {
      const r = channelByte(axis === "x" ? offset : 128);
      const g = channelByte(axis === "y" ? offset : 128);
      return `<stop offset="${i / (stops.length - 1)}" stop-color="#${r}${g}80"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><linearGradient id="field" ${gradient}>${colors}</linearGradient><rect width="128" height="128" fill="url(#field)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const SHEAR_FIELD = field("x", [32, 64, 128, 206, 238]);
const BEND_FIELD = field("y", [224, 96, 48, 96, 224]);

function DragInk({ flight, word }: { flight: InkDrive; word: string }) {
  const id = useId();
  const shear = useRef<SVGFEDisplacementMapElement>(null);
  const bend = useRef<SVGFEDisplacementMapElement>(null);
  const h = useTransform(
    () => 31 * flight.vx.get() + 21 * flight.pullX.get() + 9 * flight.vy.get(),
  );
  const v = useTransform(
    () =>
      26 * flight.vy.get() +
      24 * flight.vx.get() +
      23 * flight.pullY.get() +
      15 * flight.pullX.get(),
  );
  const filter = useTransform(() =>
    Math.abs(h.get()) + Math.abs(v.get()) > 0.35 ? `url(#${id})` : "none",
  );

  useMotionValueEvent(h, "change", (value) => {
    shear.current?.setAttribute("scale", String(value));
  });
  useMotionValueEvent(v, "change", (value) => {
    bend.current?.setAttribute("scale", String(value));
  });

  return (
    <motion.span
      aria-hidden="true"
      className="inline-block"
      data-relay-ink=""
      style={{ filter }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute size-0"
        focusable="false"
      >
        <defs>
          <filter
            colorInterpolationFilters="sRGB"
            height="216%"
            id={id}
            width="150%"
            x="-25%"
            y="-58%"
          >
            <feImage
              href={SHEAR_FIELD}
              preserveAspectRatio="none"
              result="shear"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="shear"
              ref={shear}
              result="pulled"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feImage
              href={BEND_FIELD}
              preserveAspectRatio="none"
              result="bend"
            />
            <feDisplacementMap
              in="pulled"
              in2="bend"
              ref={bend}
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      {word}
    </motion.span>
  );
}

function TargetWord({
  active,
  landed,
  reduced,
  value,
}: {
  active: boolean;
  landed: boolean;
  reduced: boolean;
  value: string;
}) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap motion-safe:transition-colors",
        active && "text-brand",
      )}
      data-relay-destination=""
      data-near={active}
    >
      {Array.from(segmenter.segment(value), ({ segment, index }, i) => (
        <motion.span
          animate={
            landed && !reduced
              ? {
                  rotate: [0, -6, 3, 0],
                  x: [0, 3, -2, 0],
                  y: [0, 6, -2, 0],
                }
              : { rotate: 0, x: 0, y: 0 }
          }
          className="inline-block"
          initial={false}
          key={`${index}-${segment}`}
          transition={{
            delay: landed && !reduced ? Math.min(i * 0.029, 0.27) : 0,
            duration: reduced ? 0 : 0.31,
            ease: EASE_OUT,
          }}
        >
          {segment.replace(" ", "\u00a0")}
        </motion.span>
      ))}
    </span>
  );
}

export default function WordRelay({
  as: Heading = "h2",
  after,
  before,
  bridge,
  className,
  destination,
  onLand,
  word,
}: WordRelayProps) {
  const layout = useRef<HTMLHeadingElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const reduced = useHydrationSafeReducedMotion();
  const flight = useWordFlight(slot, target, reduced, onLand);
  const { phase } = flight;
  const routePlaying =
    phase === "flight" || phase === "landed" || flight.returnPulse;
  const pulsing = phase === "landed" || flight.returnPulse;
  const away = phase !== "idle";
  const announced = [before, word, after, bridge, destination]
    .filter(Boolean)
    .join(" ");

  return (
    <Heading
      aria-label={announced}
      className={cn(
        "relative inline-block max-w-full select-none py-[.85em] pr-[.9em] font-medium text-foreground leading-[1.07] tracking-[-.058em]",
        className,
      )}
      data-relay-phase={phase}
      ref={layout}
    >
      <RelayRoute
        destination={target}
        layout={layout}
        reduced={reduced}
        run={routePlaying}
        source={slot}
      />

      <span className="relative block leading-none">
        {before ? <span aria-hidden="true">{before} </span> : null}
        <span className="relative inline-block whitespace-nowrap" ref={slot}>
          <span aria-hidden="true" className="invisible">
            {word}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 text-transparent opacity-0 [-webkit-text-stroke:.8px_var(--color-muted-foreground)] motion-safe:transition-opacity",
              away && "opacity-55",
            )}
            data-relay-outline=""
          >
            {word}
          </span>
          <motion.button
            aria-disabled={flight.busy}
            aria-label={`Send ${word} to ${destination}`}
            className="focus-ring absolute inset-0 z-20 min-h-11 cursor-grab touch-none select-none whitespace-nowrap rounded-sm leading-none tracking-[inherit] outline-none data-[dragging=true]:cursor-grabbing"
            data-dragging={phase === "drag"}
            data-relay-word=""
            onClick={(event) => flight.activate(event.detail)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                flight.cancel();
              }
            }}
            onLostPointerCapture={flight.cancel}
            onPointerCancel={flight.cancel}
            onPointerDown={flight.down}
            onPointerMove={flight.move}
            onPointerUp={flight.up}
            style={{
              opacity: flight.alpha,
              scaleX: flight.width,
              scaleY: flight.height,
              skewX: flight.skew,
              x: flight.x,
              y: flight.y,
            }}
            type="button"
          >
            {reduced ? word : <DragInk flight={flight} word={word} />}
          </motion.button>
        </span>
        {after ? <span aria-hidden="true"> {after}</span> : null}
      </span>

      <span aria-hidden="true" className="relative block leading-none">
        {bridge ? <span>{bridge} </span> : null}
        <span className="inline-block" ref={target}>
          <TargetWord
            active={pulsing}
            landed={pulsing}
            reduced={reduced}
            value={destination}
          />
        </span>
      </span>
      <span className="sr-only" role="status">
        {phase === "landed" ? `${word} reached ${destination}.` : ""}
      </span>
    </Heading>
  );
}
