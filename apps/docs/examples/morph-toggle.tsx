"use client";

import MorphToggle from "@repo/smoothui/components/morph-toggle";
import { BellOff, Moon, Sun } from "lucide-react";
import { useState } from "react";

const DefaultDemo = () => {
  const [checked, setChecked] = useState(false);

  return (
    <MorphToggle
      checked={checked}
      label="Toggle"
      onChange={setChecked}
      size="lg"
      variant="default"
    />
  );
};

const MorphDemo = () => {
  const [checked, setChecked] = useState(false);

  return (
    <MorphToggle
      checked={checked}
      label="Morph toggle"
      onChange={setChecked}
      size="lg"
      variant="morph"
    />
  );
};

const IconDemo = () => {
  const [checked, setChecked] = useState(false);

  return (
    <MorphToggle
      checked={checked}
      icons={{
        off: <Moon aria-hidden="true" size={14} />,
        on: <Sun aria-hidden="true" size={14} />,
      }}
      label="Theme toggle"
      onChange={setChecked}
      size="lg"
      variant="icon"
    />
  );
};

const SizesDemo = () => {
  const [checked, setChecked] = useState(true);

  return (
    <div className="flex items-center gap-6">
      <MorphToggle
        checked={checked}
        label="Small"
        onChange={setChecked}
        size="sm"
        variant="default"
      />
      <MorphToggle
        checked={checked}
        label="Medium"
        onChange={setChecked}
        size="md"
        variant="default"
      />
      <MorphToggle
        checked={checked}
        label="Large"
        onChange={setChecked}
        size="lg"
        variant="default"
      />
    </div>
  );
};

export const demoScenes = {
  Default: DefaultDemo,
  Features: DefaultDemo,
  Icon: IconDemo,
  Morph: MorphDemo,
  Sizes: SizesDemo,
  Variants: DefaultDemo,
};

export default function MorphToggleDemo() {
  const [quiet, setQuiet] = useState(false);
  return (
    <div className="flex w-full max-w-xs items-center justify-between gap-5 rounded-2xl border border-border bg-card p-4">
      <span className="flex min-w-0 items-center gap-3">
        <BellOff
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <span
          className="font-medium text-foreground text-sm"
          id="morph-toggle-quiet"
        >
          Quiet mode
        </span>
      </span>
      <MorphToggle
        aria-labelledby="morph-toggle-quiet"
        checked={quiet}
        onChange={setQuiet}
        size="lg"
        variant="morph"
      />
    </div>
  );
}
