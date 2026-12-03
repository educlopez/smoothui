"use client";

import { DURATION, EASE_OUT } from "@repo/smoothui/lib/animation";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

const CONTENT = "Send a weekly summary to workspace members.";

export function DisclosureComparison() {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const id = useId();
  const css = `${id}-css`;
  const motionId = `${id}-motion`;

  return (
    <div className="not-prose grid gap-3 rounded-xl border border-border bg-card p-4">
      <button
        aria-controls={`${css} ${motionId}`}
        aria-expanded={open}
        className="focus-ring state-transition justify-self-start rounded-md border border-border px-3 py-2 text-sm outline-none hover:bg-muted"
        onClick={() => setOpen(!open)}
        type="button"
      >
        {open ? "Hide notification settings" : "Show notification settings"}
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid min-h-24 content-start gap-2 overflow-hidden rounded-lg bg-muted p-3">
          <p className="font-medium text-sm">CSS</p>
          <p
            aria-hidden={!open}
            className={`text-muted-foreground text-sm motion-safe:transition-[opacity,transform] motion-safe:duration-150 motion-safe:ease-out ${open ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"}`}
            id={css}
          >
            {CONTENT}
          </p>
        </div>
        <div className="grid min-h-24 content-start gap-2 overflow-hidden rounded-lg bg-muted p-3">
          <p className="font-medium text-sm">Motion</p>
          <motion.p
            animate={{
              opacity: open ? 1 : 0,
              y: open || reducedMotion ? 0 : -4,
            }}
            aria-hidden={!open}
            className="text-muted-foreground text-sm"
            id={motionId}
            initial={false}
            transition={{
              duration: reducedMotion ? 0 : DURATION.fast,
              ease: EASE_OUT,
            }}
          >
            {CONTENT}
          </motion.p>
        </div>
      </div>
    </div>
  );
}
