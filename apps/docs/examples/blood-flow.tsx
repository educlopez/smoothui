"use client";
import BloodFlow from "@repo/smoothui/components/blood-flow";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";
import { BloodSource } from "./shared/blood-source";

export const fullCanvas = true;

export default function BloodFlowDemo() {
  const [amount, setAmount] = useState(1);
  const [pours, setPours] = useState(0);
  return (
    <>
      <BloodFlow
        amount={amount}
        className="h-dvh in-[#poster-root]:h-[30rem] w-full"
        replay={pours}
      >
        <div className="grid size-full place-items-center p-6">
          <BloodSource data-blood-edge="" />
        </div>
      </BloodFlow>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Amount"
          max={2}
          min={0.3}
          onChange={(event) => setAmount(event.target.valueAsNumber)}
          step={0.1}
          value={amount}
        />
        <DemoOptionButton onClick={() => setPours((count) => count + 1)}>
          Pour again
        </DemoOptionButton>
      </DemoOptionsPanel>
    </>
  );
}
