"use client";
import MeadowType from "@repo/smoothui/components/meadow-type";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { DemoOptionsPanel } from "./demo-options";

export default function MeadowTypeDemo() {
  const [text, setText] = useState("Welcome");
  const [started, setStarted] = useState(false);
  return (
    <div className="w-full max-w-[364px]">
      <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MeadowType text={text} className="rounded-none rounded-t-3xl" />
        <div className="grid justify-items-center gap-2 px-6 pt-3 pb-5 text-center">
          <span className="rounded-sm bg-success/20 px-1.5 py-0.5 font-medium text-foreground text-xs">
            Getting started
          </span>
          <p className="font-semibold text-foreground text-sm">
            {started ? "You're ready to grow." : "A little space to grow."}
          </p>
          <p className="max-w-60 text-pretty text-muted-foreground text-sm">
            {started
              ? "Your space is ready for its first idea."
              : "Collect things you love and give your ideas somewhere to take root."}
          </p>
          <button
            type="button"
            className="focus-ring state-transition mt-1 inline-flex min-h-10 items-center gap-2 rounded-full bg-foreground px-4 font-medium text-background text-sm outline-none hover:bg-foreground/85"
            onClick={() => setStarted((value) => !value)}
          >
            {started ? "Back" : "Continue"}
            {!started && <ArrowRight aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </article>
      <DemoOptionsPanel>
        <label className="grid gap-1.5 text-sm">
          Lettering
          <input
            className="focus-ring h-10 w-full rounded-md border border-input bg-card px-2.5 text-base outline-none md:text-sm"
            maxLength={24}
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
      </DemoOptionsPanel>
    </div>
  );
}
