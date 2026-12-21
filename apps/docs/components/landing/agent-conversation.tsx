"use client";
import AILoader from "@repo/smoothui/components/ai-loader";
import AIMessage from "@repo/smoothui/components/ai-message";
import AIPromptInput from "@repo/smoothui/components/ai-prompt-input";
import AIToolCall from "@repo/smoothui/components/ai-tool-call";
import { DURATION_INSTANT, EASE_OUT } from "@repo/smoothui/lib/animation";
import { useHydrationSafeReducedMotion } from "@repo/smoothui/lib/hydration-motion";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";
import { useEffect, useState } from "react";
import { ShadcnLogo } from "./logos/shadcn-logo";

const PROMPT = "Add a soft aurora behind this hero.";
const ANSWER =
  "I added Aurora Curtain. Try adjusting the bands, intensity and speed.";
const TYPE_MS = 42;
const SEND = 320 + PROMPT.length * TYPE_MS + 380;
const SEARCH = SEND + 550;
const FOUND = SEARCH + 980;
const DONE = FOUND + 840;

function TypedPrompt() {
  const [length, setLength] = useState(0);
  useEffect(() => {
    const timers = Array.from(PROMPT, (_, i) =>
      setTimeout(() => setLength(i + 1), 320 + i * TYPE_MS),
    );
    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, []);
  return (
    <div inert aria-hidden="true">
      <AIPromptInput
        value={PROMPT.slice(0, length)}
        placeholder="Describe a change…"
        aria-label="Example prompt"
      >
        <span className="flex items-center gap-1.5 px-2 text-muted-foreground text-xs">
          <ShadcnLogo className="size-3" />
          shadcn MCP
        </span>
      </AIPromptInput>
    </div>
  );
}

export function AgentConversation({
  onComplete,
  started,
}: {
  started: boolean;
  onComplete: () => void;
}) {
  const reduced = useHydrationSafeReducedMotion();
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!started || reduced) {
      return;
    }
    const timers = [SEND, SEARCH, FOUND, DONE].map((time) =>
      setTimeout(() => {
        setStage(time);
        if (time === DONE) {
          onComplete();
        }
      }, time),
    );
    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [onComplete, started, reduced]);
  const step = reduced ? DONE : stage;
  const sent = step >= SEND;
  const searching = step >= SEARCH;
  const found = step >= FOUND;
  const done = step >= DONE;
  const entrance = {
    animate: { opacity: 1, y: 0 },
    initial: reduced ? (false as const) : { opacity: 0, y: 8 },
    transition: reduced ? DURATION_INSTANT : { duration: 0.26, ease: EASE_OUT },
  };
  return (
    <div
      className="relative grid min-h-80 flex-1 items-center p-4 sm:p-6"
      data-agent-step={step}
    >
      <AnimatePresence initial={false}>
        {!sent && (
          <motion.div
            key="draft"
            className="absolute inset-x-4 grid gap-6 sm:inset-x-6"
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <AIMessage from="assistant" bubble={false}>
              What would you like to change?
            </AIMessage>
            {started ? <TypedPrompt /> : null}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        inert={!sent}
        className="grid min-w-0 gap-4"
        initial={false}
        animate={{ opacity: sent ? 1 : 0, y: sent ? 0 : 18 }}
        transition={
          reduced ? DURATION_INSTANT : { duration: 0.28, ease: EASE_OUT }
        }
      >
        <AIMessage from="user">{PROMPT}</AIMessage>
        <div className="flex items-center gap-2 font-medium text-sm">
          <ShadcnLogo className="size-3.5" />
          shadcn MCP
          <span className="text-muted-foreground text-xs">· @smoothui</span>
        </div>
        <div className="grid min-w-0 gap-2">
          <div className="grid min-h-10 items-center">
            {searching ? (
              <motion.div {...entrance}>
                <AIToolCall
                  name="search_items_in_registries"
                  status={found ? "success" : "running"}
                />
              </motion.div>
            ) : (
              sent && <AILoader label="Thinking" variant="dots" />
            )}
          </div>
          <motion.div
            initial={false}
            animate={{ opacity: found ? 1 : 0, y: found ? 0 : 5 }}
            inert={!found}
            transition={entrance.transition}
          >
            <Link
              className="focus-ring state-transition flex min-h-10 items-center justify-between gap-2 rounded-xl border border-border px-3 font-medium text-sm outline-none hover:bg-muted"
              href="/docs/components/aurora-curtain"
            >
              <span className="flex items-center gap-2">
                <span className="size-5 rounded-md bg-linear-to-tr from-brand via-brand-light to-background" />
                Aurora Curtain
              </span>
              <IconArrowUpRightFill24
                aria-hidden
                className="size-3.5 text-muted-foreground"
              />
            </Link>
          </motion.div>
        </div>
        <div className="relative">
          <motion.div
            initial={false}
            animate={{ opacity: done ? 1 : 0, y: done ? 0 : 6 }}
            transition={entrance.transition}
            inert={!done}
          >
            <AIMessage from="assistant" bubble={false}>
              {ANSWER}
            </AIMessage>
          </motion.div>
          {found && !done && (
            <div className="absolute inset-0">
              <AILoader label="Applying changes" variant="dots" />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
