"use client";

import SignalWires from "@repo/smoothui/components/signal-wires";
import { Battery, Play, Sun, Zap } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

export const fullCanvas = true;

const BARS = [
  0.26, 0.39, 0.32, 0.58, 0.43, 0.72, 0.58, 0.91, 0.66, 0.78, 0.57, 0.69, 0.44,
  0.34, 0.48, 0.34,
].map((height, position) => ({ height, id: `bar-${position}` }));
const HOP_MS = 850;
const clamp = (amount: number) => Math.min(1, Math.max(0, amount));
const progress = (time: number, start: number, end: number) =>
  clamp((time - start) / (end - start));
const pulse = (time: number, start: number, end: number) =>
  time > start && time < end ? progress(time, start, end) : undefined;
const energy = (time: number, start: number, hold: number, end: number) =>
  progress(time, start, start + 0.23) * (1 - progress(time, hold, end));

function Meter({ level, soft = false }: { level: number; soft?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-6 items-end gap-px border-border border-b"
    >
      {BARS.map(({ height, id }, index) => (
        <span
          className="h-full min-w-0 flex-1 origin-bottom rounded-t-xs bg-[var(--wire-core)]"
          key={id}
          style={{
            opacity: soft && index !== 11 ? 0.27 : 0.9,
            transform: `scaleY(${Math.max(0.055, height * level)})`,
          }}
        />
      ))}
    </span>
  );
}

function Buffer({ fill, flash }: { fill: number; flash: number }) {
  return (
    <span aria-hidden="true" className="flex gap-px" data-signal-buffer="">
      {BARS.map(({ id }, index) => (
        <span
          className="h-1.5 min-w-0 flex-1 rounded-xs border border-border bg-muted"
          key={id}
        >
          <span
            className="block h-full"
            style={{
              backgroundColor:
                Math.abs(index - fill * BARS.length) < 1.1 && flash > 0.1
                  ? "var(--color-brand)"
                  : "var(--wire-core)",
              opacity: clamp(fill * BARS.length - index + 0.15),
            }}
          />
        </span>
      ))}
    </span>
  );
}

const micro =
  "text-[0.55rem] text-muted-foreground uppercase tracking-wide @sm:text-[0.65rem]";
const readout = "font-medium tabular-nums text-foreground";

export default function SignalWiresDemo() {
  const [links, setLinks] = useState({ in: true, mix: true });
  const [cycle, setCycle] = useState<number>();
  const [elapsed, setElapsed] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (cycle === undefined || !links.in || reduced) {
      return;
    }
    const start = performance.now();
    const end = links.mix ? 3.66 : 2.0;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(end, (now - start) / HOP_MS);
      setElapsed(t);
      if (t < end) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cycle, links.in, links.mix, reduced]);

  const endTime = links.mix ? 3.66 : 2.0;
  const t = reduced && cycle !== undefined && links.in ? endTime : elapsed;
  const charging = links.in && links.mix ? progress(t, 2.85, 3.46) : 0;
  const buffer = links.in ? 0.6 + progress(t, 1.17, 1.84) * 0.19 : 0.6;
  const sourceEnergy = energy(t, 0, 0.6, 1.42);
  const storageEnergy = energy(t, 1.05, 1.81, 2.31);
  const chargerEnergy = links.mix ? energy(t, 2.78, 3.16, 3.87) : 0;
  const send = () => {
    setElapsed(0);
    setCycle((last) => (last ?? 0) + 1);
  };

  return (
    // The matte light stage keeps the filament and its low-level spill visible.
    <div className="dark relative w-full overflow-clip bg-background">
      <SignalWires
        allowDisconnect
        className="[&_[data-signal-node]]:@container h-[var(--demo-stage-height,20rem)] [&_[data-signal-node=out]]:min-h-28 [&_[data-signal-node=out]]:sm:min-h-36 [&_[data-signal-node]]:overflow-hidden"
        edges={[
          {
            connected: links.in,
            from: "in",
            pulse: pulse(t, 0.22, 1.23),
            to: "mix",
          },
          {
            connected: links.mix,
            from: "mix",
            pulse: pulse(t, 1.9, 2.89),
            to: "out",
          },
        ]}
        label="Power signal path"
        nodes={[
          {
            detail: (
              <span className="grid gap-1.5">
                <span className={micro}>Output</span>
                <span className="grid min-w-0 grid-cols-2 gap-1">
                  <span className="min-w-0 rounded-sm bg-muted/75 px-1 py-1">
                    <span className="block truncate text-[0.55rem] text-muted-foreground">
                      Power
                    </span>
                    <span className={`${readout} @sm:text-xs text-[0.57rem]`}>
                      4.2 kW
                    </span>
                  </span>
                  <span className="min-w-0 rounded-sm bg-muted/75 px-1 py-1">
                    <span className="block truncate text-[0.55rem] text-muted-foreground">
                      Sunlight
                    </span>
                    <span className={`${readout} @sm:text-xs text-[0.57rem]`}>
                      812 W/m²
                    </span>
                  </span>
                </span>
                <span className={micro}>Today</span>
                <Meter level={0.75 + sourceEnergy * 0.22} soft />
              </span>
            ),
            energy: sourceEnergy,
            icon: <Sun size={12} />,
            id: "in",
            label: "Solar array",
            wave: progress(t, 0, 0.54),
            x: 54,
            y: 82,
          },
          {
            detail: (
              <span className="grid gap-1.5">
                <span className={micro}>Mode</span>
                <span className="w-fit rounded-xs border border-info/35 bg-info/10 px-1 py-px text-[0.58rem] text-foreground">
                  Pass through
                </span>
                <span className="flex justify-between gap-1">
                  <span className={micro}>Charge</span>
                  <span className="text-[0.58rem] text-muted-foreground tabular-nums">
                    {Math.round(buffer * 100)}%
                  </span>
                </span>
                <Buffer fill={buffer} flash={storageEnergy} />
                <span className="text-[0.55rem] text-muted-foreground">
                  {storageEnergy > 0.1 ? "Routing power" : "Standby"}
                </span>
              </span>
            ),
            energy: storageEnergy,
            icon: <Battery size={12} />,
            id: "mix",
            label: "Storage",
            wave: progress(t, 1.05, 1.94),
            x: 180,
            y: 139,
          },
          {
            detail: (
              <span className="grid gap-1.5 text-center">
                <span
                  aria-hidden="true"
                  className="mx-auto grid size-6 place-items-center rounded-full border border-border bg-muted/65 text-[var(--wire-core)]"
                >
                  <Zap size={11} />
                </span>
                <span
                  className={`${readout} @sm:text-xl text-base leading-none`}
                  data-signal-output=""
                >
                  {(charging * 7.4).toFixed(1)}{" "}
                  <span className="text-[0.55rem] text-muted-foreground">
                    kW
                  </span>
                </span>
                <span className="truncate text-[0.55rem] text-muted-foreground">
                  {charging > 0.01 ? "Charging" : "Waiting for power"}
                </span>
                <Meter level={charging} />
              </span>
            ),
            energy: Math.max(chargerEnergy, charging * 0.15),
            icon: <Zap size={12} />,
            id: "out",
            label: "EV charger",
            wave: progress(t, 2.72, 3.32),
            x: 304,
            y: 89,
          },
        ]}
        onConnectionChange={(from, _, connected) => {
          if (from === "in" || from === "mix") {
            setLinks((prev) => ({ ...prev, [from]: connected }));
            if (connected) {
              send();
            } else {
              setCycle(undefined);
              setElapsed(0);
            }
          }
        }}
      />
      <button
        className="focus-ring state-transition absolute bottom-[7%] left-1/2 z-20 flex min-h-10 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3 text-foreground text-xs outline-none hover:bg-muted"
        disabled={!links.in}
        onClick={send}
        type="button"
      >
        <Play aria-hidden="true" size={12} /> Send power
      </button>
      <span className="sr-only" role="status">
        {charging > 0.995 ? "Signal received" : ""}
      </span>
    </div>
  );
}
