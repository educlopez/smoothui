"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUp, Mic, Plus, Square, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import {
  ParticleField,
  type VoiceBloomState,
  type VoicePointer,
} from "./particle-field";

export type { VoiceBloomState } from "./particle-field";

export type VoiceBloomProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onSubmit"
> & {
  /** Visual voice state, controlled by the consumer. */
  state?: VoiceBloomState;
  /** Normalized input amplitude, from zero to one. */
  level?: number;
  transcript?: string;
  placeholder?: string;
  /** Give a sample preview its own accessible label. */
  startLabel?: string;
  onStart: () => void;
  onStop?: () => void;
  onCancel?: () => void;
  onAttach?: () => void;
  onSubmit?: (text: string) => void;
};

const buttonClass =
  "focus-ring state-transition grid size-11 shrink-0 place-items-center rounded-full bg-smooth-50/10 text-current outline-none hover:bg-smooth-50/20 aria-disabled:cursor-default aria-disabled:opacity-70 dark:bg-smooth-1000/10 dark:hover:bg-smooth-1000/20";
const cueTransition = { duration: 0.18, ease: EASE_OUT };

export default function VoiceBloom({
  className,
  state = "idle",
  level = 0,
  transcript,
  startLabel = "Start voice input",
  placeholder = "Ask anything…",
  onStart,
  onStop,
  onCancel,
  onAttach,
  onSubmit,
  onPointerLeave,
  onPointerMove,
  ...props
}: VoiceBloomProps) {
  const [draft, setDraft] = useState("");
  const reduced = useReducedMotion();
  const pointer = useRef<VoicePointer>({ active: false, x: 0.56 });
  const primary = useRef<HTMLButtonElement>(null);
  const idle = state === "idle";
  const listening = state === "listening";
  const status = listening ? "Listening…" : "Processing…";
  const cue = transcript || status;
  const announcement =
    state === "processing" && transcript ? `${status} ${transcript}` : status;
  const liveStatus = idle ? "" : announcement;
  const canSend = idle && Boolean(draft.trim()) && Boolean(onSubmit);
  const stop = listening && onStop;
  const disabled = !(idle || stop);
  let primaryLabel = startLabel;
  if (canSend) {
    primaryLabel = "Send prompt";
  } else if (listening) {
    primaryLabel = "Finish voice input";
  } else if (!idle) {
    primaryLabel = "Processing voice input";
  }

  return (
    <div
      {...props}
      className={cn(
        "relative isolate min-h-36 w-full overflow-hidden rounded-3xl border border-smooth-50/10 bg-[color-mix(in_oklab,var(--color-smooth-1000)_93%,var(--color-smooth-50))] p-3 text-smooth-50 sm:p-4 dark:border-smooth-1000/10 dark:bg-smooth-100 dark:text-smooth-1000",
        className,
      )}
      data-voice-state={state}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        pointer.current.active = false;
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (
          !event.defaultPrevented &&
          listening &&
          event.pointerType === "mouse"
        ) {
          const box = event.currentTarget.getBoundingClientRect();
          pointer.current.x =
            (event.clientX - box.left) / Math.max(1, box.width);
          pointer.current.active = true;
        }
      }}
    >
      <ParticleField
        level={level}
        mode={state}
        pointer={pointer}
        reduced={reduced === true}
      />
      <form
        className="relative flex min-h-28 flex-col justify-between gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) {
            onSubmit?.(draft.trim());
            setDraft("");
          }
        }}
      >
        <div className="relative min-h-10">
          {idle ? (
            <textarea
              aria-label="Prompt"
              className="focus-ring block min-h-10 w-full resize-none rounded-md bg-transparent px-1 py-2 text-base outline-none placeholder:text-current placeholder:opacity-55"
              onChange={(event) => setDraft(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (
                  canSend &&
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={placeholder}
              rows={1}
              value={draft}
            />
          ) : (
            <AnimatePresence initial={false} mode="wait">
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                aria-hidden="true"
                className="px-1 py-2 text-base"
                exit={reduced ? undefined : { opacity: 0, y: -3 }}
                initial={reduced ? false : { opacity: 0, y: 3 }}
                key={cue}
                transition={reduced ? DURATION_INSTANT : cueTransition}
              >
                <span className={transcript ? "" : "opacity-65"}>{cue}</span>
              </motion.p>
            </AnimatePresence>
          )}
          <span className="sr-only" role="status">
            {liveStatus}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          {onAttach ? (
            <button
              aria-label="Attach file"
              className={buttonClass}
              onClick={onAttach}
              type="button"
            >
              <Plus aria-hidden="true" size={18} />
            </button>
          ) : null}
          <div className="ms-auto flex items-center gap-2">
            <button
              aria-disabled={disabled || undefined}
              aria-label={primaryLabel}
              className={buttonClass}
              onClick={() => {
                if (stop) {
                  pointer.current.active = false;
                  stop();
                } else if (idle && !canSend) {
                  onStart();
                }
              }}
              ref={primary}
              type={canSend ? "submit" : "button"}
            >
              {canSend ? <ArrowUp aria-hidden="true" size={18} /> : null}
              {listening ? <Square aria-hidden="true" size={14} /> : null}
              {canSend || listening ? null : (
                <Mic aria-hidden="true" size={18} />
              )}
            </button>
            {onCancel && !idle ? (
              <button
                aria-label="Cancel voice input"
                className={buttonClass}
                onClick={() => {
                  pointer.current.active = false;
                  primary.current?.focus();
                  onCancel();
                }}
                type="button"
              >
                <X aria-hidden="true" size={18} />
              </button>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
