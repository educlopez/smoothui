"use client";

import ActionLift from "@repo/smoothui/components/action-lift";
import {
  ArrowUpRight,
  CircleDollarSign,
  FilePlus2,
  MessageSquare,
} from "lucide-react";
import { useState } from "react";

export const fullCanvas = true;

const actions = [
  { icon: <ArrowUpRight />, label: "Chase overdue", value: "overdue" },
  { icon: <CircleDollarSign />, label: "Offer a plan", value: "plan" },
  { icon: <FilePlus2 />, label: "New invoice", value: "invoice" },
  { icon: <MessageSquare />, label: "Ask the agent", value: "agent" },
];

export default function ActionLiftDemo() {
  const [selection, setSelection] = useState("");
  return (
    <div className="w-full">
      <ActionLift
        actions={actions}
        className="h-dvh in-[#poster-root]:h-72 w-full rounded-none bg-transparent [&>button[aria-expanded=false]]:border [&>button[aria-expanded=false]]:border-border [&_[data-action-lift-tray]]:mx-auto [&_[data-action-lift-tray]]:max-w-xl"
        onAction={(value) =>
          setSelection(
            actions.find((item) => item.value === value)?.label ?? "",
          )
        }
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--color-foreground)_0.7px,transparent_0.7px)] bg-size-[16px_16px] opacity-[0.14]"
        />
      </ActionLift>
      <p className="sr-only" role="status">
        {selection ? `${selection} selected` : ""}
      </p>
    </div>
  );
}
