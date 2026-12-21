"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type PointerEvent, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import DetentOrbit from "./orbit";

export interface DetentMode {
  description: string;
  id: string;
  label: string;
  latency?: string;
  useCase?: string;
}
export interface DetentDialProps {
  className?: string;
  defaultMode?: string;
  modes: readonly DetentMode[];
  onModeChange?: (mode: DetentMode) => void;
  title?: string;
  variant?: "panel" | "orbit";
}

export default function DetentDial({
  variant = "panel",
  ...props
}: DetentDialProps) {
  return variant === "orbit" ? (
    <DetentOrbit {...props} />
  ) : (
    <DetentPanel {...props} />
  );
}

function DetentPanel({
  className,
  defaultMode,
  modes,
  onModeChange,
  title = "Answer mode",
}: DetentDialProps) {
  const count = modes.length;
  const [picked, setPicked] = useState(
    Math.max(
      0,
      modes.findIndex((entry) => entry.id === defaultMode),
    ),
  );
  const [live, setLive] = useState<number | null>(null);
  const grabbed = useRef<number | null>(null);
  const dial = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const spacing = count > 1 ? 132 / (count - 1) : 0;
  const angle = (i: number) => (count > 1 ? -66 + i * spacing : 0);
  const clamp = (i: number) => Math.min(count - 1, Math.max(0, i));
  const shown =
    live === null
      ? clamp(picked)
      : clamp(Math.round((live + 66) / (spacing || 1)));
  const mode = modes[shown];
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.26, ease: EASE_OUT };
  const measure = (event: PointerEvent<HTMLButtonElement>) => {
    const bounds = dial.current?.getBoundingClientRect();
    if (!bounds) {
      return angle(picked);
    }
    const x = event.clientX - (bounds.x + bounds.width / 2);
    const y = event.clientY - (bounds.y + bounds.height / 2);
    if (Math.hypot(x, y) < 9) {
      return live ?? angle(picked);
    }
    return Math.max(-66, Math.min(66, (Math.atan2(x, -y) * 180) / Math.PI));
  };
  const pick = (index: number) => {
    const next = modes[index];
    if (next && index !== picked) {
      setPicked(index);
      onModeChange?.(next);
    }
  };
  if (!mode) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className={cn(
        "w-full max-w-[19rem] rounded-2xl border border-border bg-card p-4 text-foreground",
        className,
      )}
      data-detent-mode={mode.id}
    >
      <div className="font-semibold text-sm">{title}</div>
      <section
        aria-label="Mode detents"
        className="relative mx-auto mt-2 h-[8.8rem] max-w-[15.5rem]"
      >
        {modes.map((item, i) => {
          const rad = (angle(i) * Math.PI) / 180;
          return (
            <button
              aria-pressed={i === shown}
              className={cn(
                "focus-ring -translate-1/2 absolute z-10 inline-flex h-10 items-center rounded-lg px-1 text-[0.69rem] outline-none",
                i === shown
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground",
              )}
              key={item.id}
              onClick={() => pick(i)}
              style={{
                left: `calc(50% + ${Math.sin(rad) * 91}px)`,
                top: 85 - Math.cos(rad) * 61,
              }}
              type="button"
            >
              {item.label}
            </button>
          );
        })}
        <button
          aria-label="Rotate mode dial"
          aria-valuemax={count}
          aria-valuemin={1}
          aria-valuenow={shown + 1}
          aria-valuetext={mode.label}
          className="focus-ring -translate-1/2 absolute top-[85px] left-1/2 grid size-[5.45rem] cursor-grab touch-none place-items-center rounded-full border border-success-foreground/30 bg-[radial-gradient(circle_at_33%_24%,var(--color-success),var(--color-green-ink)_61%,var(--color-success-foreground)_160%)] shadow-[0_8px_13px_var(--color-btn-drop),inset_0_2px_3px_var(--color-success)] outline-none active:cursor-grabbing"
          data-detent-grip=""
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              grabbed.current = null;
              setLive(null);
            }
            if (
              [
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
              ].includes(event.key)
            ) {
              event.preventDefault();
              const delta =
                event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1;
              let next = picked + delta;
              if (event.key === "Home") {
                next = 0;
              }
              if (event.key === "End") {
                next = count - 1;
              }
              pick(clamp(next));
            }
          }}
          onLostPointerCapture={() => {
            grabbed.current = null;
            setLive(null);
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) {
              return;
            }
            grabbed.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            setLive(measure(event));
          }}
          onPointerMove={(event) => {
            if (grabbed.current === event.pointerId) {
              setLive(measure(event));
            }
          }}
          onPointerUp={(event) => {
            if (grabbed.current !== event.pointerId) {
              return;
            }
            pick(clamp(Math.round((measure(event) + 66) / (spacing || 132))));
            grabbed.current = null;
            setLive(null);
          }}
          ref={(el) => {
            dial.current = el;
          }}
          role="slider"
          type="button"
        >
          <span
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full border border-success-foreground/22 shadow-[inset_0_-3px_8px_var(--color-btn-drop)]"
          />
          <motion.span
            animate={{ rotate: live ?? angle(shown) }}
            aria-hidden="true"
            className="absolute inset-2"
            initial={false}
            transition={live === null ? transition : DURATION_INSTANT}
          >
            <span className="absolute inset-y-0.5 left-1/2 w-3 -translate-x-1/2 rounded-full border border-success-foreground/35 bg-[linear-gradient(90deg,var(--color-green-ink),var(--color-success),var(--color-green-ink))] shadow-[2px_2px_5px_var(--color-btn-drop)]" />
            <span className="absolute top-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-on-brand ring-1 ring-success-foreground/40" />
          </motion.span>
        </button>
      </section>
      <div className="min-h-24 rounded-xl bg-muted p-3" aria-live="polite">
        <div className="font-semibold text-sm">{mode.label}</div>
        <div className="mt-1 text-muted-foreground text-xs">
          {mode.description}
        </div>
        {mode.latency || mode.useCase ? (
          <dl className="mt-3 flex justify-between gap-2 border-border border-t pt-2 text-xs">
            <div>
              <dt className="text-muted-foreground">Latency</dt>
              <dd className="font-medium">{mode.latency ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Best for</dt>
              <dd className="font-medium">{mode.useCase ?? "—"}</dd>
            </div>
          </dl>
        ) : null}
      </div>
    </section>
  );
}
