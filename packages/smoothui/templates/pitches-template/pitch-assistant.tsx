"use client";

import AILoader from "@repo/smoothui/components/ai-loader";
import AIPromptInput from "@repo/smoothui/components/ai-prompt-input";
import AIResponse from "@repo/smoothui/components/ai-response";
import AISuggestions from "@repo/smoothui/components/ai-suggestions";
import AITaskList from "@repo/smoothui/components/ai-task-list";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { Sparkles, Undo2, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { PitchAssistant, PitchMessage } from "./pitch-data";

const THINK_MS = 700;
const WORD_MS = 26;
/** Splits after each space, so line breaks survive being put back together. */
const WORDS = /(?<= )/;

/**
 * Plays `text` as if a model were writing it: a pause, then word by word.
 * There is no model here. Replace the timer with your endpoint's stream.
 */
const useStream = (onText: (text: string) => void) => {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<"idle" | "thinking" | "writing">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The latest callback, so a parent that re-renders on every word is not
  // written to through a stale draft.
  const write = useRef(onText);
  useEffect(() => {
    write.current = onText;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const stop = () => {
    clearTimeout(timer.current);
    setPhase("idle");
  };

  const start = (text: string) => {
    clearTimeout(timer.current);
    if (shouldReduceMotion) {
      write.current(text);
      return;
    }
    const words = text.split(WORDS);
    let count = 0;
    const step = () => {
      count += 1;
      write.current(words.slice(0, count).join(""));
      if (count < words.length) {
        timer.current = setTimeout(step, WORD_MS);
      } else {
        setPhase("idle");
      }
    };
    setPhase("thinking");
    timer.current = setTimeout(() => {
      setPhase("writing");
      step();
    }, THINK_MS);
  };

  return { phase, start, stop };
};

/** A long thread in three sentences, with what is still open. */
export const ThreadSummary = ({
  messages,
  summary,
}: {
  messages: PitchMessage[];
  summary: NonNullable<PitchAssistant["summary"]>;
}) => {
  const [text, setText] = useState("");
  const { phase, start } = useStream(setText);
  const isDone = phase === "idle" && text !== "";

  if (phase === "idle" && !isDone) {
    return (
      <div className="py-3">
        <SmoothButton
          className="-ml-3 text-muted-foreground"
          onClick={() => start(summary.text)}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Sparkles aria-hidden="true" />
          Summarize {messages.length} messages
        </SmoothButton>
      </div>
    );
  }

  return (
    <section aria-label="Summary" className="flex flex-col gap-4 py-5">
      {phase === "thinking" ? (
        <AILoader label="Reading the thread" variant="dots" />
      ) : (
        <AIResponse
          citations={messages.map((message, index) => ({
            id: message.id,
            index: index + 1,
            title: `${message.from.name}, ${message.time}`,
          }))}
          isStreaming={!isDone}
          text={text}
        />
      )}
      {isDone ? (
        <AITaskList
          label="Open points"
          tasks={summary.openPoints.map((point) => ({
            id: point.id,
            label: point.label,
            status: point.done ? "done" : "pending",
          }))}
        />
      ) : null}
      <p className="sr-only" role="status">
        {isDone ? summary.text : ""}
      </p>
    </section>
  );
};

/**
 * Tell it what to say and it writes in the reply field, where the text is yours
 * to edit. It never sends.
 */
export const WriteWithAI = ({
  body,
  onBodyChange,
  onClose,
  replies,
}: {
  body: string;
  onBodyChange: (body: string) => void;
  onClose: () => void;
  replies: PitchAssistant["replies"];
}) => {
  const { phase, start, stop } = useStream(onBodyChange);
  // What was in the field before, for the way back.
  const [previous, setPrevious] = useState<string | null>(null);
  const isBusy = phase !== "idle";

  const write = (text: string) => {
    setPrevious(body);
    start(text);
  };

  return (
    <section
      aria-label="Write with AI"
      className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3"
    >
      <div className="flex min-h-8 items-center gap-2 text-sm">
        {isBusy ? (
          <AILoader
            label={phase === "thinking" ? "Thinking" : "Writing"}
            variant="dots"
          />
        ) : (
          <p className="font-medium">What should it say?</p>
        )}
        <span className="ml-auto flex">
          {previous !== null && !isBusy ? (
            <SmoothButton
              onClick={() => {
                onBodyChange(previous);
                setPrevious(null);
              }}
              size="xs"
              type="button"
              variant="ghost"
            >
              <Undo2 aria-hidden="true" />
              Undo
            </SmoothButton>
          ) : null}
          <SmoothButton
            aria-label="Close Write with AI"
            className="text-muted-foreground"
            onClick={onClose}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </SmoothButton>
        </span>
      </div>
      <div inert={isBusy}>
        <AISuggestions
          onSelect={(suggestion) => {
            const reply = replies.find((item) => item.id === suggestion.id);
            if (reply) {
              write(reply.text);
            }
          }}
          suggestions={replies}
        />
      </div>
      <AIPromptInput
        aria-label="Instructions for the reply"
        onStop={stop}
        // A script cannot follow free instructions: it plays the first reply.
        onSubmit={() => write(replies[0].text)}
        placeholder="Or describe the reply…"
        state={isBusy ? "streaming" : "idle"}
      />
      <p className="sr-only" role="status">
        {previous !== null && !isBusy ? "The reply is ready to edit." : ""}
      </p>
    </section>
  );
};
