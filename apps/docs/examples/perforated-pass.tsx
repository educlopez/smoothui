"use client";

import PerforatedPass from "@repo/smoothui/components/perforated-pass";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;

export default function PerforatedPassDemo() {
  const [ticket, setTicket] = useState(0);
  return (
    <div className="grid min-h-[var(--demo-stage-height,18rem)] w-full place-items-center px-5 py-5 sm:px-10">
      <div className="grid w-full max-w-[32rem] justify-items-center pr-6 sm:pr-8">
        <PerforatedPass
          code="0314"
          date="21 JUL"
          doors="19:00"
          edition="07"
          issuer="SmoothUI Sessions"
          key={ticket}
          seat="314"
          seatLabel="Row C · Seat 14"
          subtitle="Piano and strings, played in the round."
          title="Afterlight"
          venue="Studio North"
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setTicket((value) => value + 1)}>
          Reset ticket
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
