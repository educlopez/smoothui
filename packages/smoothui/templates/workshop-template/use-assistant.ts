"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Job } from "./workshop-data";

const THINK_MS = 700;
const TOOL_MS = 900;
const WORD_MS = 28;

export type AssistantIntent =
  | "check"
  | "draft"
  | "help"
  | "plan"
  | "summary"
  | "translate";

export type AssistantTurn =
  | { from: "mechanic"; id: string; text: string }
  | {
      /** What the mechanic answered to a proposed action. */
      accepted?: boolean;
      from: "assistant";
      id: string;
      intent: AssistantIntent;
      /** The words on screen when the answer was stopped. */
      stoppedAt?: number;
    };

export interface AssistantRun {
  /** Words revealed so far. */
  count: number;
  phase: "streaming" | "thinking" | "tool";
  threadId: string;
  total: number;
  turnId: string;
}

const HELP =
  "This demo runs on a script, so I only know a few things: draft a reply, summarize the conversation, check whether the parts fit this bike, and plan the next steps.";

/** Keywords stand in for a model. First match wins. */
const INTENTS: [RegExp, AssistantIntent][] = [
  [/translat|spanish/i, "translate"],
  [/draft|reply|answer|write|respond/i, "draft"],
  [/part|fit|compatib|cassette|work with|conflict/i, "check"],
  [/plan|next|follow|should/i, "plan"],
  [/summar|catch|happen|what|history/i, "summary"],
];

const intentOf = (thread: Job, text: string): AssistantIntent => {
  const intent = INTENTS.find(([pattern]) => pattern.test(text))?.[1] ?? "help";
  return intent === "translate" && !thread.assistant.translation
    ? "help"
    : intent;
};

export const answerFor = (thread: Job, intent: AssistantIntent): string => {
  const { drafts, fitCheck, plan, summary, translation } = thread.assistant;
  const answers: Record<AssistantIntent, string> = {
    check: fitCheck.text,
    draft: drafts.warm,
    help: HELP,
    plan: plan.text,
    summary,
    translate: translation?.text ?? HELP,
  };
  return answers[intent];
};

/**
 * One conversation with the assistant per job.
 *
 * It lives above the panel, so closing it or opening another job neither
 * loses the conversation nor stops an answer. There is no model: `ask` picks a
 * scripted answer and plays the stages of a request. Point it at your endpoint
 * and feed `count` from the stream.
 */
export const useAssistant = () => {
  const shouldReduceMotion = useReducedMotion();
  const [turns, setTurns] = useState<Record<string, AssistantTurn[]>>({});
  const [live, setLive] = useState<AssistantRun | null>(null);
  const lastId = useRef(0);
  const phase = live?.phase;
  const turnId = live?.turnId;

  // biome-ignore lint/correctness/useExhaustiveDependencies: each run restarts the stage timers
  useEffect(() => {
    if (!phase) {
      return;
    }
    if (phase !== "streaming") {
      const isThinking = phase === "thinking";
      const timer = setTimeout(
        () =>
          setLive((run) =>
            run ? { ...run, phase: isThinking ? "tool" : "streaming" } : run,
          ),
        isThinking ? THINK_MS : TOOL_MS,
      );
      return () => clearTimeout(timer);
    }
    const timer = setInterval(
      () =>
        setLive((run) =>
          run && run.count + 1 < run.total
            ? { ...run, count: run.count + 1 }
            : null,
        ),
      WORD_MS,
    );
    return () => clearInterval(timer);
  }, [phase, turnId]);

  const ask = (thread: Job, text: string, intent = intentOf(thread, text)) => {
    lastId.current += 1;
    const id = `turn-${lastId.current}`;
    setTurns((current) => ({
      ...current,
      [thread.id]: [
        ...(current[thread.id] ?? []),
        { from: "mechanic", id: `${id}-question`, text },
        { from: "assistant", id, intent },
      ],
    }));
    if (!shouldReduceMotion) {
      setLive({
        count: 0,
        phase: "thinking",
        threadId: thread.id,
        total: answerFor(thread, intent).split(" ").length,
        turnId: id,
      });
    }
  };

  const patchTurn = (
    threadId: string,
    id: string,
    patch: { accepted?: boolean; stoppedAt?: number },
  ) =>
    setTurns((current) => ({
      ...current,
      [threadId]: (current[threadId] ?? []).map((turn) =>
        turn.id === id && turn.from === "assistant"
          ? { ...turn, ...patch }
          : turn,
      ),
    }));

  const stop = () => {
    if (live) {
      patchTurn(live.threadId, live.turnId, { stoppedAt: live.count });
      setLive(null);
    }
  };

  return {
    ask,
    decide: (threadId: string, id: string, accepted: boolean) =>
      patchTurn(threadId, id, { accepted }),
    live,
    stop,
    turnsOf: (threadId: string) => turns[threadId] ?? [],
  };
};

/** Waits a beat, then reveals `text` word by word. Instant if motion is off. */
export const useReveal = (text: string) => {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(" ");
  const total = words.length;
  // Minus one is the pause before the first word.
  const [count, setCount] = useState(-1);

  useEffect(() => {
    if (shouldReduceMotion || count >= total) {
      return;
    }
    const timer = setTimeout(
      () => setCount((current) => current + 1),
      count < 0 ? THINK_MS : WORD_MS,
    );
    return () => clearTimeout(timer);
  }, [count, shouldReduceMotion, total]);

  const isDone = Boolean(shouldReduceMotion) || count >= total;
  return {
    isDone,
    isWaiting: !isDone && count < 0,
    visible: isDone ? text : words.slice(0, Math.max(count, 0)).join(" "),
  };
};
