"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUp, Check, ThumbsDown, ThumbsUp, Undo2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export type HelpfulPulseProps = ComponentPropsWithRef<"div"> & {
  onResponse?: (value: boolean | null) => void;
  onComment?: (value: boolean, text: string) => void;
};

const BUTTON =
  "focus-ring state-transition grid size-11 shrink-0 place-items-center rounded-full outline-none";

export default function HelpfulPulse({
  className,
  onResponse,
  onComment,
  ...props
}: HelpfulPulseProps) {
  const [vote, setVote] = useState<boolean | null>(null);
  const [sent, setSent] = useState(false);
  const [draft, setDraft] = useState("");
  const focusPending = useRef(false);
  const lastVote = useRef(true);
  const helpful = useRef<HTMLButtonElement>(null);
  const notHelpful = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const transition = reduce ? DURATION_INSTANT : SPRING_SNAPPY;

  useLayoutEffect(() => {
    if (!focusPending.current) {
      return;
    }
    focusPending.current = false;
    if (sent) {
      undo.current?.focus({ preventScroll: true });
    } else if (vote === null) {
      (lastVote.current ? helpful : notHelpful).current?.focus({
        preventScroll: true,
      });
    } else {
      field.current?.focus({ preventScroll: true });
    }
  }, [sent, vote]);

  const choose = (next: boolean | null) => {
    focusPending.current = true;
    if (next !== null) {
      lastVote.current = next;
    }
    setVote(next);
    setDraft("");
    setSent(false);
    onResponse?.(next);
  };

  const Icon = vote ? ThumbsUp : ThumbsDown;
  const text = draft.trim();

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-xs flex-col items-center gap-2",
        className,
      )}
    >
      <p className="font-medium text-foreground text-sm" role="status">
        {sent ? "Thanks for your feedback" : "Was this helpful?"}
      </p>
      <div className="grid min-h-12 w-full grid-cols-1 place-items-center">
        {vote === null ? (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-1 rounded-full border border-border bg-card p-0.5"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            transition={transition}
          >
            <button
              aria-label="Helpful"
              className={cn(BUTTON, "hover:bg-primary")}
              onClick={() => choose(true)}
              ref={helpful}
              type="button"
            >
              <ThumbsUp aria-hidden="true" size={17} />
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-border" />
            <button
              aria-label="Not helpful"
              className={cn(BUTTON, "hover:bg-primary")}
              onClick={() => choose(false)}
              ref={notHelpful}
              type="button"
            >
              <ThumbsDown aria-hidden="true" size={17} />
            </button>
          </motion.div>
        ) : null}
        {sent ? (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-1 rounded-full border border-border bg-card p-0.5"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            transition={transition}
          >
            <span
              aria-hidden="true"
              className="ms-2 grid size-7 place-items-center rounded-full bg-success text-success-foreground"
            >
              <Check size={15} />
            </span>
            <button
              className="focus-ring state-transition flex h-11 items-center gap-1.5 rounded-full px-3 font-medium text-sm outline-none hover:bg-primary"
              onClick={() => choose(null)}
              ref={undo}
              type="button"
            >
              <Undo2 aria-hidden="true" size={14} /> Undo
            </button>
          </motion.div>
        ) : null}
        {vote !== null && !sent ? (
          <motion.form
            animate={{ opacity: 1, scale: 1 }}
            className="flex w-full min-w-0 items-center gap-1 rounded-full border border-border bg-card p-0.5"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (!text) {
                return;
              }
              focusPending.current = true;
              onComment?.(vote, text);
              setSent(true);
            }}
            transition={transition}
          >
            <button
              aria-label="Change vote"
              className={cn(
                BUTTON,
                "bg-primary text-primary-foreground hover:bg-muted",
              )}
              onClick={() => choose(null)}
              type="button"
            >
              <Icon aria-hidden="true" size={17} />
            </button>
            <input
              aria-label="Comment"
              className="focus-ring h-9 pointer-coarse:h-(--sui-control) min-w-0 flex-1 rounded-md bg-transparent px-1 text-base outline-none md:pointer-fine:text-sm"
              maxLength={500}
              onChange={(event) => setDraft(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.stopPropagation();
                  choose(null);
                }
              }}
              placeholder={vote ? "What worked well?" : "What could be better?"}
              ref={field}
              required
              value={draft}
            />
            <button
              aria-label="Send comment"
              className={cn(
                BUTTON,
                "bg-brand text-on-brand disabled:bg-transparent disabled:text-muted-foreground",
              )}
              disabled={!text}
              type="submit"
            >
              <ArrowUp aria-hidden="true" size={18} />
            </button>
          </motion.form>
        ) : null}
      </div>
    </div>
  );
}
