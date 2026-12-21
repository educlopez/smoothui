"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface MatrixProfile {
  id: string;
  label: string;
  price: string;
  shares: readonly number[];
}
export interface RouteMatrixProps {
  className?: string;
  models: readonly string[];
  onProfileChange?: (profile: MatrixProfile) => void;
  profiles: readonly MatrixProfile[];
}

const colors = [
  "var(--color-info)",
  "var(--color-brand)",
  "var(--color-success)",
  "var(--color-warning)",
];
export default function RouteMatrix({
  className,
  models,
  profiles,
  onProfileChange,
}: RouteMatrixProps) {
  const instance = useId();
  const [hydrated, setHydrated] = useState(false);
  const [choice, setChoice] = useState(profiles[0]?.id ?? "");
  const reduced = useReducedMotion();
  useEffect(() => setHydrated(true), []);
  const active =
    profiles.find((profile) => profile.id === choice) ?? profiles[0];
  if (!active) {
    return null;
  }
  const midpoint = 53;
  const yAt = (index: number) =>
    models.length <= 1 ? midpoint : 12 + (index * 82) / (models.length - 1);
  return (
    <section
      aria-label="Model routing"
      className={cn(
        "w-full max-w-md rounded-xl border border-border bg-card p-3 text-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">Model routing</h3>
        <fieldset
          aria-label="Routing strategy"
          className="flex gap-0.5 rounded-full bg-muted p-0.5"
        >
          {profiles.map((profile) => (
            <button
              type="button"
              aria-pressed={profile.id === active.id}
              key={profile.id}
              onClick={() => {
                setChoice(profile.id);
                onProfileChange?.(profile);
              }}
              className={cn(
                "focus-ring state-transition min-h-8 rounded-full px-2 text-[10px] outline-none",
                profile.id === active.id
                  ? "bg-card font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {profile.label}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="mt-3 border-border border-b pb-2">
        <p className="text-muted-foreground text-xs">Estimated cost per run</p>
        <div
          className="relative grid h-8 overflow-hidden text-2xl tabular-nums tracking-tight"
          aria-live="polite"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={active.price}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -14 }}
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.24, ease: EASE_OUT }
              }
            >
              {active.price}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center py-2">
        <svg
          aria-hidden="true"
          className="w-full"
          viewBox="0 0 295 106"
          fill="none"
        >
          <path d="M12 53H110" stroke="var(--color-border)" strokeWidth="2" />
          <circle cx="12" cy="53" r="4" fill="var(--color-foreground)" />
          {models.map((model, index) => {
            const end = yAt(index);
            const share = active.shares[index] ?? 0;
            const path = `M12 ${midpoint} H100 C145 ${midpoint} 140 ${end} 182 ${end} H281`;
            const color = colors[index % colors.length];
            return (
              <g key={model}>
                <motion.path
                  animate={{
                    opacity: share ? 0.86 : 0.19,
                    strokeWidth: 1 + share / 60,
                  }}
                  data-route={model}
                  d={path}
                  stroke={color}
                  strokeLinecap="round"
                  transition={
                    reduced
                      ? DURATION_INSTANT
                      : { duration: 0.27, ease: EASE_OUT }
                  }
                />
                <circle cx="281" cy={end} r="3" fill={color} />
                {!hydrated || reduced || share <= 0 ? null : (
                  <g key={`${instance}:${active.id}:${model}`}>
                    <circle r="3" fill={color}>
                      <animateMotion
                        begin={`${index * 0.15}s`}
                        dur={`${1.25 + (100 - share) / 85}s`}
                        path={path}
                        repeatCount="indefinite"
                      />
                    </circle>
                    {share >= 28 ? (
                      <circle r="2" fill={color}>
                        <animateMotion
                          begin={`${0.63 + index * 0.12}s`}
                          dur="1.85s"
                          path={path}
                          repeatCount="indefinite"
                        />
                      </circle>
                    ) : null}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
        <dl className="grid h-full content-around pr-1 font-medium text-[10px]">
          {models.map((model, index) => (
            <div key={model} className="flex justify-between gap-1.5">
              <dt>{model}</dt>
              <dd className="tabular-nums">{active.shares[index] ?? 0}%</dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="grid grid-cols-2 gap-1 border-border border-t pt-2">
        {models.map((model, i) => (
          <li key={model}>
            <div className="flex min-h-8 items-center gap-1.5 px-1.5 text-xs">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
                style={{ color: colors[i % colors.length] }}
              />
              {model}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
