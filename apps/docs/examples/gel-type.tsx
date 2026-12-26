"use client";

import { DemoOptionRange, DemoOptionsPanel } from "@docs/examples/demo-options";
import { ExperimentCanvas } from "@docs/examples/experiment-canvas";
import GelType, { GEL_TYPE_PALETTE } from "@repo/smoothui/components/gel-type";
import Input from "@repo/smoothui/components/input";
import { useEffect, useId, useRef, useState } from "react";

export const fullCanvas = true;

const SLOTS = ["First", "Second", "Third", "Fourth"];

function GelColorOption({
  color,
  label,
  onChange,
}: {
  color: string;
  label: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = ref.current;
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!(input && ctx)) {
      return;
    }
    ctx.fillStyle = getComputedStyle(input).color;
    ctx.fillRect(0, 0, 1, 1);
    const channels = ctx.getImageData(0, 0, 1, 1).data.slice(0, 3);
    input.value = `#${Array.from(channels, (channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  }, []);
  return (
    <input
      aria-label={label}
      className="focus-ring size-10 cursor-pointer rounded-md border-0 bg-transparent outline-none"
      onChange={(event) => onChange(event.currentTarget.value)}
      ref={ref}
      style={{ color }}
      type="color"
    />
  );
}

export default function GelTypeDemo() {
  const textId = useId();
  const [text, setText] = useState("GEL");
  const [palette, setPalette] = useState<string[]>(() => [...GEL_TYPE_PALETTE]);
  const [elasticity, setElasticity] = useState(67);
  const [thickness, setThickness] = useState(100);
  const [transparency, setTransparency] = useState(34);

  return (
    <ExperimentCanvas
      controls={
        <DemoOptionsPanel>
          <label htmlFor={textId} className="grid gap-1 px-2 py-1 text-sm">
            Text
            <Input
              id={textId}
              autoComplete="off"
              className="w-40 uppercase"
              maxLength={8}
              onChange={(event) => setText(event.currentTarget.value)}
              type="text"
              value={text}
            />
            <span className="text-muted-foreground text-xs">
              A–Z, up to 8 characters
            </span>
          </label>
          <div className="grid grid-cols-4 gap-1.5 px-2 py-1">
            {SLOTS.map((slot, i) => (
              <GelColorOption
                color={palette[i]}
                key={slot}
                label={`${slot} colour`}
                onChange={(value) =>
                  setPalette((current) =>
                    current.map((color, index) =>
                      index === i ? value : color,
                    ),
                  )
                }
              />
            ))}
          </div>
          <DemoOptionRange
            label="Elasticity"
            max={100}
            min={0}
            onChange={(event) =>
              setElasticity(event.currentTarget.valueAsNumber)
            }
            unit="%"
            value={elasticity}
          />
          <DemoOptionRange
            label="Thickness"
            max={130}
            min={62}
            onChange={(event) =>
              setThickness(event.currentTarget.valueAsNumber)
            }
            unit="%"
            value={thickness}
          />
          <DemoOptionRange
            label="Transparency"
            max={100}
            min={0}
            onChange={(event) =>
              setTransparency(event.currentTarget.valueAsNumber)
            }
            unit="%"
            value={transparency}
          />
        </DemoOptionsPanel>
      }
    >
      {() => (
        <div className="grid w-full place-items-center px-3 sm:px-8">
          <GelType
            elasticity={elasticity / 100}
            palette={palette}
            text={text}
            thickness={thickness / 100}
            transparency={transparency / 100}
          />
        </div>
      )}
    </ExperimentCanvas>
  );
}
