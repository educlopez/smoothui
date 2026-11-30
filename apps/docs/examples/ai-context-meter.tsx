"use client";

import AIContextMeter from "@repo/smoothui/components/ai-context-meter";
import { useEffect, useState } from "react";

const LIMIT = 200_000;
const STEP_MS = 900;
const STEP_TOKENS = 24_000;

const BREAKDOWN = [
  { label: "System prompt", tokens: 1800 },
  { label: "Attached files", tokens: 48_000 },
  { label: "Conversation", tokens: 96_000 },
];

const Example = () => {
  const [used, setUsed] = useState(148_000);

  useEffect(() => {
    const interval = setInterval(
      () =>
        setUsed((current) => (current + STEP_TOKENS) % (LIMIT + STEP_TOKENS)),
      STEP_MS
    );
    return () => clearInterval(interval);
  }, []);

  return <AIContextMeter breakdown={BREAKDOWN} limit={LIMIT} used={used} />;
};

export default Example;
