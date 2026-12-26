"use client";
import Badge from "@repo/smoothui/components/badge";
import Input from "@repo/smoothui/components/input";
import MeadowType from "@repo/smoothui/components/meadow-type";
import { ArrowRight } from "lucide-react";
import { useId, useState } from "react";
import { DemoOptionsPanel } from "./demo-options";

export default function MeadowTypeDemo() {
  const textId = useId();
  const [text, setText] = useState("Welcome");
  const [started, setStarted] = useState(false);
  return (
    <div className="w-full max-w-[364px]">
      <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <MeadowType text={text} className="rounded-none rounded-t-3xl" />
        <div className="grid justify-items-center gap-2 px-6 pt-3 pb-5 text-center">
          <Badge variant="success">Getting started</Badge>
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
        <label htmlFor={textId} className="grid gap-1.5 text-sm">
          Lettering
          <Input
            id={textId}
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
