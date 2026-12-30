"use client";

import AIApproval from "@repo/smoothui/components/ai-approval";
import {
  AIBranch,
  AIBranchMessages,
  AIBranchNext,
  AIBranchPage,
  AIBranchPrevious,
  AIBranchSelector,
} from "@repo/smoothui/components/ai-branch";
import AIConversation from "@repo/smoothui/components/ai-conversation";
import type { AIState } from "@repo/smoothui/components/ai-core";
import AILoader from "@repo/smoothui/components/ai-loader";
import AIMessage from "@repo/smoothui/components/ai-message";
import AIPromptInput from "@repo/smoothui/components/ai-prompt-input";
import AIReasoning from "@repo/smoothui/components/ai-reasoning";
import AIResponse from "@repo/smoothui/components/ai-response";
import AISuggestions, {
  type AISuggestion,
} from "@repo/smoothui/components/ai-suggestions";
import AITaskList from "@repo/smoothui/components/ai-task-list";
import AIToolCall from "@repo/smoothui/components/ai-tool-call";
import SiriOrb from "@repo/smoothui/components/siri-orb";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { CornerDownLeft } from "lucide-react";
import { useState } from "react";
import {
  type AssistantIntent,
  type AssistantRun,
  type AssistantTurn,
  answerFor,
} from "./use-assistant";
import type { Job, ReplyTone } from "./workshop-data";

type AnswerTurn = Extract<AssistantTurn, { from: "assistant" }>;

const CITATIONS = [
  { id: "messages", index: 1, title: "Rider's messages" },
  { id: "sheet", index: 2, title: "Job sheet" },
];

const TONES: { label: string; value: ReplyTone }[] = [
  { label: "Warm", value: "warm" },
  { label: "Plain", value: "plain" },
  { label: "Short", value: "short" },
];

const SUGGESTIONS: { id: AssistantIntent; label: string }[] = [
  { id: "draft", label: "Draft a reply" },
  { id: "summary", label: "Summarize" },
  { id: "check", label: "Check the parts" },
  { id: "plan", label: "Plan next steps" },
];

const REASONING: Record<AssistantIntent, string> = {
  check:
    "Listing every part on the job and every part requested, then comparing each one with the limits of this bike.",
  draft:
    "Reading what the rider asked, then the job sheet, so the reply does not promise a part that cannot go on.",
  help: "Looking for something I can do with that.",
  plan: "Weighing the last messages against the sheet to order what comes next.",
  summary: "Reading the conversation from the last reply onwards.",
  translate: "Turning the reply into the rider's language, in plain words.",
};

const suggestionsFor = (
  thread: Job,
  turns: AssistantTurn[],
): AISuggestion[] => {
  const asked = new Set(
    turns.map((turn) => (turn.from === "assistant" ? turn.intent : null)),
  );
  const { translation } = thread.assistant;
  const all: AISuggestion[] = [
    ...SUGGESTIONS,
    ...(translation
      ? [{ id: "translate", label: `Reply in ${translation.language}` }]
      : []),
  ];
  return all.filter((item) => !asked.has(item.id as AssistantIntent));
};

export interface ReplyAssistantProps {
  /** The answer being written right now, if it belongs to this job. */
  live: AssistantRun | null;
  onAsk: (text: string, intent?: AssistantIntent) => void;
  onDecide: (turnId: string, isAccepted: boolean) => void;
  onStop: () => void;
  /** Puts a draft in the composer. It never sends anything by itself. */
  onUseDraft: (text: string) => void;
  thread: Job;
  turns: AssistantTurn[];
}

/** A conversation about the open job, next to the one with the rider. */
export const ReplyAssistant = ({
  live,
  onAsk,
  onDecide,
  onStop,
  onUseDraft,
  thread,
  turns,
}: ReplyAssistantProps) => {
  const suggestions = suggestionsFor(thread, turns);
  const ask = (suggestion: AISuggestion) =>
    onAsk(suggestion.label, suggestion.id as AssistantIntent);
  const last = turns.at(-1);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AIConversation
        className="flex-1"
        contentKey={`${turns.length}-${live?.phase}-${live?.count}`}
      >
        <div className="flex min-h-full flex-col gap-5 p-4">
          {turns.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <SiriOrb size="56px" state="idle" />
              <p className="text-balance text-muted-foreground text-sm">
                Ask about {thread.name.split(" ")[0]}'s messages or bike.
              </p>
              <AISuggestions
                className="[&_ul]:justify-center"
                onSelect={ask}
                suggestions={suggestions}
              />
            </div>
          ) : null}

          {turns.map((turn) =>
            turn.from === "mechanic" ? (
              <AIMessage from="user" key={turn.id}>
                {turn.text}
              </AIMessage>
            ) : (
              <Answer
                key={turn.id}
                onDecide={(isAccepted) => onDecide(turn.id, isAccepted)}
                onUseDraft={onUseDraft}
                run={live?.turnId === turn.id ? live : null}
                thread={thread}
                turn={turn}
              />
            ),
          )}

          {turns.length > 0 && !live && suggestions.length > 0 ? (
            <AISuggestions onSelect={ask} suggestions={suggestions} />
          ) : null}
        </div>
      </AIConversation>

      {/* Words arrive one by one for the eye. A screen reader gets the whole
          answer once, when it is finished. */}
      <p className="sr-only" role="status">
        {last?.from === "assistant" && !live
          ? answerFor(thread, last.intent)
          : ""}
      </p>

      <div className="shrink-0 px-3 pb-3">
        <AIPromptInput
          aria-label="Ask the assistant"
          onStop={onStop}
          onSubmit={(text) => onAsk(text)}
          placeholder="Ask the assistant…"
          state={live ? "streaming" : "idle"}
        />
        <p className="pt-2 text-center text-muted-foreground text-xs">
          Scripted demo. Read a draft before you send it.
        </p>
      </div>
    </div>
  );
};

const orbState = (run: AssistantRun | null): AIState => {
  if (!run) {
    return "done";
  }
  return run.phase === "streaming" ? "streaming" : "thinking";
};

const Answer = ({
  onDecide,
  onUseDraft,
  run,
  thread,
  turn,
}: {
  onDecide: (isAccepted: boolean) => void;
  onUseDraft: (text: string) => void;
  run: AssistantRun | null;
  thread: Job;
  turn: AnswerTurn;
}) => {
  const { intent, stoppedAt } = turn;
  const answer = answerFor(thread, intent);
  const isStopped = stoppedAt !== undefined;
  const shown = run?.count ?? stoppedAt;
  const text =
    shown === undefined ? answer : answer.split(" ").slice(0, shown).join(" ");
  const isDone = !(run || isStopped);
  const isWaiting = run !== null && run.phase !== "streaming";
  const hasTool = intent !== "help" && run?.phase !== "thinking";
  const isDraft = intent === "draft" || intent === "translate";
  const { sheet } = thread;

  return (
    <AIMessage
      avatar={<SiriOrb size="22px" state={orbState(run)} />}
      bubble={false}
      className="[&>div:last-child]:flex-1"
      copyText={isDone && !isDraft ? answer : undefined}
      from="assistant"
    >
      <div className="flex w-full flex-col gap-3">
        <AIReasoning
          collapseWhenDone
          duration={isWaiting ? undefined : 2}
          isStreaming={isWaiting}
        >
          {REASONING[intent]}
        </AIReasoning>

        {hasTool ? (
          <AIToolCall
            args={<code>{`{ "ticket": "${thread.ticket}" }`}</code>}
            name="read_job_sheet"
            result={
              <span>
                {sheet.parts.length} parts, {sheet.limits.length} limits,{" "}
                {sheet.history.length} visits
              </span>
            }
            status={run?.phase === "tool" ? "running" : "success"}
            summary={thread.ticket}
          />
        ) : null}

        {isWaiting ? <AILoader label="Working" variant="dots" /> : null}

        {isWaiting ? null : (
          <AnswerBody
            isDone={isDone}
            isStreaming={run !== null}
            onDecide={onDecide}
            onUseDraft={onUseDraft}
            text={text}
            thread={thread}
            turn={turn}
          />
        )}
      </div>
    </AIMessage>
  );
};

const AnswerBody = ({
  isDone,
  isStreaming,
  onDecide,
  onUseDraft,
  text,
  thread,
  turn,
}: {
  isDone: boolean;
  isStreaming: boolean;
  onDecide: (isAccepted: boolean) => void;
  onUseDraft: (text: string) => void;
  text: string;
  thread: Job;
  turn: AnswerTurn;
}) => {
  const { fitCheck, plan } = thread.assistant;

  if (turn.intent === "draft" && isDone) {
    return <DraftVersions onUseDraft={onUseDraft} thread={thread} />;
  }

  return (
    <>
      {turn.intent === "check" && fitCheck.items.length > 0 ? (
        <AITaskList
          label={fitCheck.flagged ? "One part does not fit" : "Everything fits"}
          tasks={fitCheck.items.map((item) => ({
            id: item.name,
            label: item.name,
            note: item.note,
            status: item.ok ? "done" : "failed",
          }))}
        />
      ) : null}

      <div lang={turn.intent === "translate" ? "es" : undefined}>
        <AIResponse
          citations={CITATIONS}
          isStreaming={isStreaming}
          text={text}
        />
      </div>

      {turn.intent === "translate" && isDone ? (
        <UseDraftButton onClick={() => onUseDraft(text)} />
      ) : null}

      {turn.intent === "plan" && isDone ? (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm marker:text-muted-foreground">
            {plan.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <AIApproval
            onDecide={(option) => onDecide(option.id === "add")}
            options={[
              { id: "add", label: "Add to the timeline" },
              { id: "skip", label: "Not now" },
            ]}
            question={`${plan.followUp}?`}
            resolvedId={resolvedOption(turn.accepted)}
          />
        </>
      ) : null}
    </>
  );
};

const resolvedOption = (accepted?: boolean): string | undefined => {
  if (accepted === undefined) {
    return;
  }
  return accepted ? "add" : "skip";
};

/** The same reply in three tones, one at a time. */
const DraftVersions = ({
  onUseDraft,
  thread,
}: {
  onUseDraft: (text: string) => void;
  thread: Job;
}) => {
  const [index, setIndex] = useState(0);
  const { drafts } = thread.assistant;
  return (
    <AIBranch onBranchChange={setIndex}>
      <AIBranchMessages>
        {TONES.map((tone) => (
          <p
            className="text-pretty rounded-xl border border-border bg-card p-3 text-sm leading-relaxed"
            key={tone.value}
          >
            {drafts[tone.value]}
          </p>
        ))}
      </AIBranchMessages>
      <div className="flex items-center gap-1">
        <UseDraftButton
          onClick={() => onUseDraft(drafts[TONES[index].value])}
        />
        <AIBranchSelector className="ml-auto px-0" from="assistant">
          <span aria-live="polite" className="text-muted-foreground text-xs">
            {TONES[index].label}
          </span>
          <AIBranchPrevious />
          <AIBranchPage />
          <AIBranchNext />
        </AIBranchSelector>
      </div>
    </AIBranch>
  );
};

const UseDraftButton = ({ onClick }: { onClick: () => void }) => (
  <SmoothButton
    className="self-start"
    onClick={onClick}
    size="sm"
    type="button"
    variant="candy"
  >
    <CornerDownLeft aria-hidden="true" />
    Use as reply
  </SmoothButton>
);

export default ReplyAssistant;
