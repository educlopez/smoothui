"use client";

import AIApproval, {
  type AIApprovalOption,
} from "@repo/smoothui/components/ai-approval";
import AIDiff, { type AIDiffLine } from "@repo/smoothui/components/ai-diff";
import AIPromptInput from "@repo/smoothui/components/ai-prompt-input";
import { CheckCircle2, CircleX, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const DEFAULT_PROMPT = "Update the dashboard announcement.";
const OPTIONS: AIApprovalOption[] = [
  { id: "approve", label: "Approve" },
  { id: "reject", label: "Reject" },
];
const PROPOSED_EDIT: AIDiffLine[] = [
  { content: "The dashboard is in private beta.", kind: "removed" },
  { content: "The new dashboard is ready to preview.", kind: "added" },
];

type Flow =
  | { stage: "draft" }
  | { stage: "review" | "approved" | "rejected"; prompt: string };

export default function AIApprovalFlow() {
  const [flow, setFlow] = useState<Flow>({ stage: "draft" });
  const [draft, setDraft] = useState(DEFAULT_PROMPT);
  const composer = useRef<HTMLDivElement>(null);
  const review = useRef<HTMLFieldSetElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const resetFocus = useRef(false);
  const { stage } = flow;

  useEffect(() => {
    if (stage === "review") {
      review.current?.querySelector("button")?.focus();
    } else if (stage === "draft") {
      if (resetFocus.current) {
        composer.current?.querySelector("textarea")?.focus();
        resetFocus.current = false;
      }
    } else {
      result.current?.focus();
    }
  }, [stage]);

  const reset = () => {
    resetFocus.current = true;
    setDraft(DEFAULT_PROMPT);
    setFlow({ stage: "draft" });
  };

  const approved = stage === "approved";
  const finished = approved || stage === "rejected";
  const ResultIcon = approved ? CheckCircle2 : CircleX;

  if (flow.stage === "draft") {
    return (
      <div
        className="w-full max-w-md [&_button]:min-h-10 [&_button]:min-w-10"
        ref={composer}
      >
        <AIPromptInput
          aria-label="Draft prompt"
          maxLength={240}
          onSubmit={(prompt) => setFlow({ prompt, stage: "review" })}
          onValueChange={setDraft}
          placeholder="What should the draft cover?"
          value={draft}
        />
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="self-end break-words rounded-xl bg-primary px-3 py-2 text-primary-foreground text-sm [overflow-wrap:anywhere]">
        {flow.prompt}
      </p>
      <AIDiff lines={PROPOSED_EDIT} title="dashboard-announcement.md" />
      <fieldset
        className="[&_button]:focus-ring min-w-0 [&_button]:min-h-10 [&_button]:outline-none"
        ref={review}
      >
        <legend className="sr-only">Draft review</legend>
        <AIApproval
          onDecide={({ id }) => {
            setFlow({
              prompt: flow.prompt,
              stage: id === "approve" ? "approved" : "rejected",
            });
          }}
          options={OPTIONS}
          question="Apply this edit?"
        >
          Nothing is sent or saved.
        </AIApproval>
      </fieldset>
      {finished ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background p-3">
          <h2
            className="focus-ring flex items-center gap-2 rounded-sm font-medium text-sm outline-none"
            ref={result}
            tabIndex={-1}
          >
            <ResultIcon
              aria-hidden="true"
              className={approved ? "text-success" : "text-muted-foreground"}
              size={18}
            />
            {approved ? "Edit approved" : "Edit rejected"}
          </h2>
          <button
            className="focus-ring state-transition flex min-h-10 items-center gap-1.5 rounded-md px-2 text-muted-foreground text-sm outline-none hover:bg-muted hover:text-foreground"
            onClick={reset}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={15} />
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}
