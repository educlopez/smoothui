"use client";
import { cn } from "@repo/smoothui-utils";
import { Check, CornerDownLeft, ThumbsDown, ThumbsUp } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export type HelpfulPulseProps = ComponentPropsWithRef<"div"> & {
  onResponse?: (value: boolean | null) => void;
  onComment?: (value: boolean, text: string) => void;
};
export default function HelpfulPulse({
  className,
  onResponse,
  onComment,
  ...props
}: HelpfulPulseProps) {
  const [vote, set] = useState<boolean | null>(null),
    [done, finish] = useState(false);
  const reduced = useReducedMotion(),
    first = useRef<HTMLButtonElement>(null),
    field = useRef<HTMLInputElement>(null),
    undo = useRef<HTMLButtonElement>(null);
  function choose(next: boolean | null) {
    set(next);
    finish(false);
    onResponse?.(next);
    requestAnimationFrame(() => {
      (next === null ? first : field).current?.focus({ preventScroll: true });
    });
  }
  const Icon = vote ? ThumbsUp : ThumbsDown;
  const button =
    "focus-ring state-transition grid size-11 place-items-center rounded-full bg-card text-foreground shadow-sm ring-1 ring-border outline-none hover:bg-primary";
  const transition = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-xs flex-col items-center gap-3",
        className
      )}
    >
      <span role="status" className="text-muted-foreground text-sm">
        {done ? "Thanks for your feedback" : "Was this helpful?"}
      </span>
      <motion.div
        layout={!reduced}
        transition={transition}
        className={cn(
          "flex h-11 items-center gap-2 rounded-full",
          vote !== null &&
            !done &&
            "w-full bg-card shadow-sm ring-1 ring-border"
        )}
      >
        {vote === null &&
          [true, false].map((v) => {
            const Thumb = v ? ThumbsUp : ThumbsDown;
            return (
              <button
                key={String(v)}
                ref={v ? first : undefined}
                type="button"
                aria-label={v ? "Helpful" : "Not helpful"}
                onClick={() => choose(v)}
                className={button}
              >
                <Thumb aria-hidden="true" size={18} />
              </button>
            );
          })}
        {done === true && (
          <button
            ref={undo}
            type="button"
            className="focus-ring flex h-11 items-center gap-2 rounded-full bg-muted px-4 font-medium text-sm outline-none"
            onClick={() => choose(null)}
          >
            <Check size={17} aria-hidden="true" /> Undo
          </button>
        )}
        {vote !== null && !done && (
          <motion.form
            className="flex w-full items-center"
            initial={reduced ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={transition}
            onSubmit={(e) => {
              e.preventDefault();
              const text = field.current?.value.trim();
              if (!text) {
                return;
              }
              onComment?.(vote, text);
              finish(true);
              requestAnimationFrame(() =>
                undo.current?.focus({ preventScroll: true })
              );
            }}
          >
            <button
              type="button"
              aria-label="Change vote"
              className={cn(
                "focus-ring grid size-11 shrink-0 place-items-center rounded-full outline-none",
                vote ? "text-success" : "text-destructive"
              )}
              onClick={() => choose(null)}
            >
              <Icon aria-hidden="true" size={18} />
            </button>
            <input
              ref={field}
              required
              maxLength={500}
              aria-label="Comment"
              placeholder={vote ? "What worked well?" : "What could be better?"}
              className="focus-ring h-9 min-w-0 flex-1 rounded-md bg-transparent px-1 text-base text-foreground outline-none md:text-sm"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  choose(null);
                }
              }}
            />
            <button
              type="submit"
              className="focus-ring grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none"
              aria-label="Send comment"
            >
              <CornerDownLeft aria-hidden="true" size={16} />
            </button>
          </motion.form>
        )}
      </motion.div>
    </div>
  );
}
