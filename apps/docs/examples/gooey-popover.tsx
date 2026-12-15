"use client";

import GooeyPopover from "@repo/smoothui/components/gooey-popover";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";

export default function GooeyPopoverDemo() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speed, setSpeed] = useState(320);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText("https://smoothui.dev");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-52 w-full items-center justify-center pt-14">
      <GooeyPopover
        contentWidth={248}
        isOpen={open}
        onOpenChange={setOpen}
        speed={speed / 1000}
        triggerLabel="Share link"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-sm">smoothui.dev</span>
          <SmoothButton
            aria-label={copied ? "Link copied" : "Copy link"}
            onClick={copyLink}
            size="sm"
            type="button"
            variant="outline"
          >
            {copied ? "Copied" : "Copy link"}
          </SmoothButton>
        </div>
      </GooeyPopover>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Motion duration"
          max={500}
          min={150}
          onChange={(event) => setSpeed(event.currentTarget.valueAsNumber)}
          step={10}
          unit="ms"
          value={speed}
        />
      </DemoOptionsPanel>
    </div>
  );
}
