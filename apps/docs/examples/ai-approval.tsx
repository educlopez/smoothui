"use client";

import AIApproval from "@repo/smoothui/components/ai-approval";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { useState } from "react";

const Example = () => {
  const [runId, setRunId] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-8">
      <AIApproval
        key={runId}
        onDecide={() => {
          // Demo only.
        }}
        options={[
          { detail: "core line", id: "three", label: "Three flavours" },
          { detail: "full case", id: "five", label: "Five flavours" },
          { id: "one", label: "Just one hero" },
        ]}
        question="How many flavours should we launch?"
      >
        Cold-chain capacity covers five, but marketing has budget for three.
      </AIApproval>

      <AIApproval
        key={`destructive-${runId}`}
        options={[
          { id: "keep", label: "Keep the draft" },
          { destructive: true, id: "delete", label: "Delete all 412 rows" },
        ]}
        question="Clear the staging table before the import?"
      />

      <SmoothButton
        className="w-fit"
        shape="pill"
        size="xs"
        variant="outline"
        onClick={() => setRunId((current) => current + 1)}
        type="button"
      >
        Ask again
      </SmoothButton>
    </div>
  );
};

export default Example;
