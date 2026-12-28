"use client";
import BloodType from "@repo/smoothui/components/blood-type";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;

export default function BloodTypeDemo() {
  const [amount, setAmount] = useState(1);
  const [plays, setPlays] = useState(0);
  return (
    <>
      <BloodType
        amount={amount}
        className="h-dvh in-[#poster-root]:h-[30rem] w-full cursor-pointer select-none"
        replay={plays}
      >
        <div className="flex size-full items-start justify-center in-[#poster-root]:pt-24 pt-[22dvh]">
          <h2
            className="whitespace-nowrap font-black text-[clamp(5rem,24vw,17rem)] text-foreground leading-none"
            data-loupe-layer=""
          >
            Bleed
          </h2>
        </div>
      </BloodType>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Amount"
          max={2}
          min={0.3}
          onChange={(event) => setAmount(event.target.valueAsNumber)}
          step={0.1}
          value={amount}
        />
        <DemoOptionButton onClick={() => setPlays((count) => count + 1)}>
          Bleed again
        </DemoOptionButton>
      </DemoOptionsPanel>
    </>
  );
}
