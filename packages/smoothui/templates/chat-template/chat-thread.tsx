"use client";

import AIApproval, {
  type AIApprovalOption,
} from "@repo/smoothui/components/ai-approval";
import AIArtifact from "@repo/smoothui/components/ai-artifact";
import AIContextMeter from "@repo/smoothui/components/ai-context-meter";
import AIConversation from "@repo/smoothui/components/ai-conversation";
import type { AIState } from "@repo/smoothui/components/ai-core";
import AIDiff from "@repo/smoothui/components/ai-diff";
import AILoader from "@repo/smoothui/components/ai-loader";
import AIMessage from "@repo/smoothui/components/ai-message";
import AIPromptInput, {
  type AIPromptAttachment,
} from "@repo/smoothui/components/ai-prompt-input";
import AIReasoning from "@repo/smoothui/components/ai-reasoning";
import AIResponse from "@repo/smoothui/components/ai-response";
import AISources from "@repo/smoothui/components/ai-sources";
import AISuggestions from "@repo/smoothui/components/ai-suggestions";
import AITaskList, {
  type AITask,
} from "@repo/smoothui/components/ai-task-list";
import AIToolCall from "@repo/smoothui/components/ai-tool-call";
import type { DropdownMenuItemConfig } from "@repo/smoothui/components/dropdown-menu";
import DropdownMenu from "@repo/smoothui/components/dropdown-menu";
import SiriOrb from "@repo/smoothui/components/siri-orb";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { Check, ChevronDown, PanelLeftOpen, Paperclip } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ATTACHABLE_FILES,
  type ChatTurn,
  CONTEXT_LIMIT,
  MODELS,
  SIMULATED_REPLY,
  STARTER_SUGGESTIONS,
} from "./chat-data";

const THINK_MS = 900;
const TOOL_MS = 1900;
const STREAM_INTERVAL_MS = 45;
/** Rough English ratio, good enough for a meter that is showing pressure. */
const CHARS_PER_TOKEN = 4;
const SYSTEM_TOKENS = 1800;
const TOKENS_PER_SOURCE = 9200;
const TOKENS_PER_ATTACHMENT = 6400;

type LivePhase = "idle" | "thinking" | "tool" | "streaming";

const formatClock = (date: Date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export interface ChatThreadProps {
  className?: string;
  /** Opens the conversation list on narrow screens, where it has no column. */
  onOpenSidebar?: () => void;
  /** The transcript belongs to the parent; the thread only asks to change it. */
  onTurnsChange: (update: (turns: ChatTurn[]) => ChatTurn[]) => void;
  title: string;
  turns: ChatTurn[];
}

type AssistantTurn = Extract<ChatTurn, { from: "assistant" }>;

const nextId = (turns: ChatTurn[]) => `live-${turns.length}`;

/** The scripted reply as a finished turn, or the part shown before a stop. */
const replyTurn = (turns: ChatTurn[], partial?: string): AssistantTurn => ({
  from: "assistant",
  id: nextId(turns),
  reasoning: SIMULATED_REPLY.reasoning,
  text: partial ?? SIMULATED_REPLY.text,
  timestamp: formatClock(new Date()),
  tool: { ...SIMULATED_REPLY.tool },
  ...(partial === undefined
    ? { suggestions: [...SIMULATED_REPLY.suggestions] }
    : {}),
  citations: [...SIMULATED_REPLY.citations],
  sources: [...SIMULATED_REPLY.sources],
});

export const ChatThread = ({
  className,
  onOpenSidebar,
  onTurnsChange,
  title,
  turns,
}: ChatThreadProps) => {
  const [phase, setPhase] = useState<LivePhase>("idle");
  const [streamed, setStreamed] = useState("");
  const [draftAttachments, setDraftAttachments] = useState<
    AIPromptAttachment[]
  >([]);
  const [model, setModel] = useState<string>(MODELS[0].label);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) {
      clearTimeout(timer);
    }
    timers.current = [];
  }, []);

  // Leaving mid-answer lets it finish in the background, so coming back shows a
  // reply instead of a question nobody answered.
  const live = useRef({ onTurnsChange, phase });
  useEffect(() => {
    live.current = { onTurnsChange, phase };
  });
  useEffect(
    () => () => {
      clearTimers();
      if (live.current.phase !== "idle") {
        live.current.onTurnsChange((current) => [
          ...current,
          replyTurn(current),
        ]);
      }
    },
    [clearTimers],
  );

  useEffect(() => {
    if (phase !== "streaming") {
      return;
    }
    const words = SIMULATED_REPLY.text.split(" ");
    let index = 0;
    const interval = setInterval(() => {
      index += 1;
      setStreamed(words.slice(0, index).join(" "));
      if (index >= words.length) {
        clearInterval(interval);
        setPhase("idle");
        live.current.onTurnsChange((current) => [
          ...current,
          replyTurn(current),
        ]);
        setStreamed("");
      }
    }, STREAM_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [phase]);

  const answer = () => {
    clearTimers();
    setPhase("thinking");
    // Stand-ins for a request's stages. No model runs here.
    timers.current.push(setTimeout(() => setPhase("tool"), THINK_MS));
    timers.current.push(setTimeout(() => setPhase("streaming"), TOOL_MS));
  };

  const send = (value: string) => {
    const draft = value.trim();
    if (!draft || phase !== "idle") {
      return;
    }

    const attachments = draftAttachments;
    setDraftAttachments([]);
    onTurnsChange((current) => [
      ...current,
      {
        attachments: attachments.length > 0 ? attachments : undefined,
        from: "user",
        id: nextId(current),
        text: draft,
        timestamp: formatClock(new Date()),
      },
    ]);
    answer();
  };

  /** Drops the answer and asks again. */
  const retry = (id: string) => {
    onTurnsChange((current) => current.filter((turn) => turn.id !== id));
    answer();
  };

  /** Records the choice in the transcript, with the assistant's answer to it. */
  const decide = (turn: AssistantTurn, option: AIApprovalOption) =>
    onTurnsChange((current) => [
      ...current.map((item) =>
        item.id === turn.id ? { ...turn, decision: option.id } : item,
      ),
      {
        from: "assistant",
        id: nextId(current),
        text: turn.approval?.replies[option.id] ?? "Done.",
        timestamp: formatClock(new Date()),
      },
    ]);

  const stop = () => {
    clearTimers();
    // What was already on screen stays in the transcript.
    if (streamed) {
      onTurnsChange((current) => [...current, replyTurn(current, streamed)]);
    }
    setPhase("idle");
    setStreamed("");
  };

  const isBusy = phase !== "idle";
  const previousTurn = turns.at(-2);
  const lastTurn = turns.at(-1);
  const state: AIState = phase === "streaming" ? "streaming" : "thinking";
  // Derived from what is actually on screen, so an empty chat reads as empty
  // instead of inheriting a fixture's 67k. A fixed number here was a lie the
  // moment you pressed "New chat".
  const breakdown = useMemo(() => {
    // Everything the model would actually have been sent, not just the prose:
    // a reasoning trace and an artifact's source are the bulk of a real turn.
    const transcript =
      turns.reduce((total, turn) => {
        if (turn.from === "user") {
          return total + turn.text.length;
        }
        return (
          total +
          (turn.text?.length ?? 0) +
          (turn.reasoning?.length ?? 0) +
          (turn.artifact?.code.length ?? 0) +
          (turn.tool ? turn.tool.args.length + turn.tool.result.length : 0) +
          (turn.diff?.lines.reduce(
            (chars, line) => chars + line.content.length,
            0,
          ) ?? 0)
        );
      }, 0) / CHARS_PER_TOKEN;
    const retrieved = turns.reduce(
      (total, turn) =>
        total +
        (turn.from === "assistant" && turn.sources
          ? turn.sources.length * TOKENS_PER_SOURCE
          : 0) +
        (turn.from === "user" && turn.attachments
          ? turn.attachments.length * TOKENS_PER_ATTACHMENT
          : 0),
      0,
    );

    return [
      { label: "System", tokens: SYSTEM_TOKENS },
      {
        label: "Transcript",
        tokens: Math.round(transcript + streamed.length / CHARS_PER_TOKEN),
      },
      ...(retrieved > 0
        ? [{ label: "Retrieved files", tokens: retrieved }]
        : []),
    ];
  }, [turns, streamed]);

  const used = breakdown.reduce((total, item) => total + item.tokens, 0);

  return (
    <section
      className={cn("flex min-w-0 flex-1 flex-col overflow-y-auto", className)}
    >
      <header className="flex items-center gap-3 border-border/60 border-b px-4 py-2.5">
        {/* The only way into the conversation list on a phone, where the sidebar
            has no column of its own. */}
        {onOpenSidebar ? (
          <SmoothButton
            aria-label="Open conversations"
            className="-ml-1 text-muted-foreground md:hidden"
            onClick={onOpenSidebar}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <PanelLeftOpen aria-hidden="true" size={16} />
          </SmoothButton>
        ) : null}
        <h2 className="min-w-0 flex-1 truncate font-medium text-sm">{title}</h2>
        <AIContextMeter
          breakdown={breakdown}
          limit={CONTEXT_LIMIT}
          used={used}
        />
      </header>

      <AIConversation
        className="min-h-40 flex-1 px-4"
        contentKey={`${turns.length}-${streamed.length}-${phase}`}
      >
        {/* `px-2`, not decoration: the scroller clips at its padding box, and the
              orb avatar sat flush against that edge — its glow extends past its
              own 26px box, so the left of it was being shaved off. */}
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-5 px-2 py-5">
          {turns.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
              <SiriOrb size="64px" state="idle" />
              <p className="text-muted-foreground text-sm">
                Ask about sales, stores or staffing.
              </p>
              <AISuggestions
                className="[&_ul]:justify-center"
                onSelect={(suggestion) => send(suggestion.label)}
                suggestions={STARTER_SUGGESTIONS}
              />
            </div>
          )}

          {turns.map((turn) => (
            <ChatTurnView
              key={turn.id}
              onDecide={decide}
              // Only the last answer, and only one given here: replaying a
              // finished transcript has nothing to retry against.
              onRetry={
                !isBusy &&
                turn.id === lastTurn?.id &&
                turn.id.startsWith("live-") &&
                turn.text !== undefined &&
                previousTurn?.from === "user"
                  ? retry
                  : undefined
              }
              onSuggestion={send}
              turn={turn}
            />
          ))}

          {isBusy && (
            <AIMessage
              avatar={<SiriOrb size="26px" state={state} />}
              bubble={false}
              from="assistant"
            >
              <div className="flex flex-col gap-3">
                <AIReasoning collapseWhenDone isStreaming>
                  {SIMULATED_REPLY.reasoning}
                </AIReasoning>

                {phase !== "thinking" && (
                  <AIToolCall
                    args={<code>{SIMULATED_REPLY.tool.args}</code>}
                    name={SIMULATED_REPLY.tool.name}
                    result={<span>{SIMULATED_REPLY.tool.result}</span>}
                    status={phase === "tool" ? "running" : "success"}
                    summary={SIMULATED_REPLY.tool.summary}
                  />
                )}

                {phase === "streaming" ? (
                  <AIResponse
                    citations={[...SIMULATED_REPLY.citations]}
                    isStreaming
                    text={streamed}
                  />
                ) : (
                  <AILoader label="Thinking" showElapsed variant="dots" />
                )}
              </div>
            </AIMessage>
          )}
        </div>
      </AIConversation>

      <div className="border-border/60 border-t px-4 py-3">
        <div className="mx-auto w-full max-w-2xl">
          <AIPromptInput
            aria-label="Ask about the shop"
            attachments={draftAttachments}
            maxLength={2000}
            onAttach={() => {
              // Stands in for a file dialog: adds the next unattached file, so
              // the control does something real instead of miming it.
              setDraftAttachments((current) => {
                const next = ATTACHABLE_FILES.find(
                  (file) => !current.some((item) => item.id === file.id),
                );
                return next ? [...current, next] : current;
              });
            }}
            onRemoveAttachment={(id) =>
              setDraftAttachments((current) =>
                current.filter((file) => file.id !== id),
              )
            }
            onStop={stop}
            onSubmit={send}
            placeholder="Ask anything about the shop…"
            state={isBusy ? "streaming" : "idle"}
          >
            <ModelPicker onSelect={setModel} value={model} />
          </AIPromptInput>
          <p className="pt-2 text-center text-muted-foreground text-xs">
            Simulated responses. Nothing is sent anywhere.
          </p>
        </div>
      </div>
    </section>
  );
};

/**
 * One transcript turn.
 *
 * Every assistant part is optional and rendered in the order an agent produces
 * it: thinking, tools, plan, changes, artifact, prose, then what it read. New AI
 * components slot in as one more branch here.
 */
const ChatTurnView = ({
  onDecide,
  onRetry,
  onSuggestion,
  turn,
}: {
  onDecide: (turn: AssistantTurn, option: AIApprovalOption) => void;
  onRetry?: (id: string) => void;
  onSuggestion: (value: string) => void;
  turn: ChatTurn;
}) => {
  if (turn.from === "user") {
    return (
      <AIMessage copyText={turn.text} from="user" timestamp={turn.timestamp}>
        <span className="flex flex-col gap-2">
          {turn.text}
          {turn.attachments && turn.attachments.length > 0 && (
            <span className="flex flex-wrap justify-end gap-1.5">
              {turn.attachments.map((file) => (
                <span
                  className="flex items-center gap-1.5 rounded-lg bg-background/15 px-2 py-1 text-xs"
                  key={file.id}
                >
                  <Paperclip aria-hidden="true" size={11} />
                  {file.name}
                  <span className="opacity-70">{formatBytes(file.size)}</span>
                </span>
              ))}
            </span>
          )}
        </span>
      </AIMessage>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <AIMessage
        avatar={<SiriOrb size="26px" state="done" />}
        bubble={false}
        copyText={turn.text}
        from="assistant"
        onRetry={onRetry ? () => onRetry(turn.id) : undefined}
        onVote={() => {
          // Demo only — no telemetry leaves the page.
        }}
        timestamp={turn.timestamp}
      >
        <div className="flex flex-col gap-3">
          {turn.reasoning ? (
            <AIReasoning collapseWhenDone duration={4}>
              {turn.reasoning}
            </AIReasoning>
          ) : null}

          {turn.tool ? (
            <AIToolCall
              args={<code>{turn.tool.args}</code>}
              name={turn.tool.name}
              result={<span>{turn.tool.result}</span>}
              status="success"
              summary={turn.tool.summary}
            />
          ) : null}

          {turn.tasks ? (
            <AITaskList
              label={turn.tasks.label}
              tasks={settleTasks(turn.tasks.tasks, turn)}
            />
          ) : null}

          {turn.diff ? (
            <AIDiff lines={turn.diff.lines} title={turn.diff.title} />
          ) : null}

          {turn.artifact ? (
            <AIArtifact
              code={
                <pre className="whitespace-pre-wrap">{turn.artifact.code}</pre>
              }
              copyText={turn.artifact.code}
              preview={<SummerBannerPreview />}
              title={turn.artifact.title}
            />
          ) : null}

          {turn.text ? (
            <AIResponse citations={turn.citations} text={turn.text} />
          ) : null}

          {turn.sources ? <AISources sources={turn.sources} /> : null}
        </div>
      </AIMessage>

      {turn.approval ? (
        <AIApproval
          className="sm:ml-9 sm:w-auto"
          onDecide={(option) => onDecide(turn, option)}
          options={turn.approval.options}
          question={turn.approval.question}
          resolvedId={turn.decision}
        />
      ) : null}

      {turn.suggestions ? (
        <AISuggestions
          className="sm:pl-9"
          label="Follow-ups"
          onSelect={(suggestion) => onSuggestion(suggestion.label)}
          suggestions={turn.suggestions}
        />
      ) : null}
    </div>
  );
};

/** A decision finishes the plan. Discarding it leaves the last step undone. */
const settleTasks = (tasks: AITask[], turn: AssistantTurn): AITask[] => {
  const option = turn.approval?.options.find(
    (item) => item.id === turn.decision,
  );
  if (!option) {
    return tasks;
  }
  return tasks.map((task) => {
    const isOpen =
      task.status === "running" ||
      (task.status === "pending" && !option.destructive);
    return isOpen ? { ...task, status: "done" as const } : task;
  });
};

const KIB = 1024;
const MIB = KIB * KIB;

const formatBytes = (size?: number) => {
  if (!size) {
    return "";
  }
  return size >= MIB
    ? `${(size / MIB).toFixed(1)} MB`
    : `${Math.round(size / KIB)} KB`;
};

const ModelPicker = ({
  onSelect,
  value,
}: {
  onSelect: (label: string) => void;
  value: string;
}) => {
  const items: DropdownMenuItemConfig[] = MODELS.map((option) => ({
    icon:
      option.label === value ? (
        <Check aria-label="Selected" size={16} />
      ) : (
        <span aria-hidden="true" className="block size-4" />
      ),
    key: option.id,
    label: option.label,
    onSelect: () => onSelect(option.label),
  }));

  return (
    <DropdownMenu align="start" items={items}>
      <SmoothButton
        aria-label={`Model: ${value}`}
        className="font-normal text-muted-foreground"
        size="xs"
        type="button"
        variant="ghost"
      >
        {value}
        <ChevronDown aria-hidden="true" size={12} />
      </SmoothButton>
    </DropdownMenu>
  );
};

/** The artifact's rendered pane — the real banner, not a grey box. */
const SummerBannerPreview = () => (
  <section className="rounded-2xl bg-gradient-to-br from-brand/20 to-info/20 p-6 text-foreground">
    <p className="text-[0.65rem] uppercase tracking-widest">Summer 2026</p>
    <h3 className="mt-1.5 font-semibold text-2xl">Two scoops, one price</h3>
    <p className="mt-2 max-w-sm text-sm">
      Every weekday before 5pm, all summer.
    </p>
  </section>
);

export default ChatThread;
