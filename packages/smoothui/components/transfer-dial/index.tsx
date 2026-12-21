"use client";

import { cn } from "@repo/smoothui-utils";
import { Download, RotateCcw, X } from "lucide-react";
import { useId } from "react";

export interface TransferDialProps {
  className?: string;
  label: string;
  onCancel?: () => void;
  onStart?: () => void;
  progress: number;
  remaining?: string;
  running?: boolean;
  speed?: string;
  transferred: string;
}

const digits = [
  "01110100011001110101110011000101110",
  "00100011000010000100001000010001110",
  "01110100010000100010001000100011111",
  "11110000010000101110000010000111110",
  "00010001100101010010111110001000010",
  "11111100001000011110000010000111110",
  "00110010001000011110100011000101110",
  "11111000010001000100010000100001000",
  "01110100011000101110100011000101110",
  "01110100011000101111000010001001100",
];
const tick = new Set([
  "0:3",
  "1:4",
  "2:5",
  "3:6",
  "4:5",
  "5:4",
  "6:3",
  "7:2",
  "8:1",
  "9:0",
]);

export default function TransferDial({
  className,
  label,
  progress,
  transferred,
  speed = "—",
  remaining = "—",
  onStart,
  onCancel,
  running = false,
}: TransferDialProps) {
  const id = useId();
  const percent = Math.floor(
    Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0)),
  );
  const done = percent === 100;
  const padded = String(percent).padStart(2, "0");
  const stops = 94;
  const state = running ? "running" : "idle";
  const status = running ? "Downloading" : "Ready to download";
  const message = done ? "Downloaded" : status;
  const cancellable = running && !done && onCancel;
  return (
    <section
      aria-label={label}
      className={cn(
        "dark relative w-full max-w-[17rem] overflow-hidden rounded-3xl border border-foreground/20 bg-background/45 px-4 pt-3 pb-4 text-foreground shadow-lg backdrop-blur-xl",
        className,
      )}
      data-transfer-state={done ? "done" : state}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 pt-1.5">
          <div className="truncate font-semibold text-sm">{label}</div>
          <div className="text-muted-foreground text-xs" role="status">
            {message}
          </div>
        </div>
        {cancellable ? (
          <button
            aria-label="Cancel download"
            className="focus-ring grid size-10 shrink-0 place-items-center rounded-full bg-card/70 outline-none hover:bg-card"
            onClick={onCancel}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
        {!cancellable && onStart ? (
          <button
            aria-label={done ? "Restart download" : "Start download"}
            className="focus-ring grid size-10 shrink-0 place-items-center rounded-full bg-card/70 outline-none hover:bg-card"
            onClick={onStart}
            type="button"
          >
            {done ? (
              <RotateCcw aria-hidden="true" className="size-4" />
            ) : (
              <Download aria-hidden="true" className="size-4" />
            )}
          </button>
        ) : null}
      </div>
      <div
        aria-label="Download progress"
        aria-valuenow={percent}
        className="mx-auto my-2 max-w-[8.75rem]"
        role="progressbar"
      >
        <svg
          aria-hidden="true"
          className="block w-full overflow-visible fill-foreground"
          viewBox="0 0 124 124"
        >
          <defs>
            <filter height="300%" id={id} width="300%" x="-100%" y="-100%">
              <feGaussianBlur stdDeviation="2.9" />
              <feBlend in2="SourceGraphic" />
            </filter>
          </defs>
          {Array.from({ length: stops }, (_, i) => {
            const angle = (2 * Math.PI * i) / stops - Math.PI / 2;
            const distance = (percent / 100) * stops - i;
            return (
              <circle
                cx={62 + 48 * Math.cos(angle)}
                cy={62 + 48 * Math.sin(angle)}
                fillOpacity={distance > 0 ? 1 : 0.19}
                filter={
                  distance > 0 && distance < 8 ? `url(#${id})` : undefined
                }
                key={`ring-${angle}`}
                r={distance > 0 && distance < 4 ? 1.5 : 1.05}
              />
            );
          })}
          {Array.from({ length: 11 * 7 }, (_, i) => {
            const col = i % 11;
            const row = Math.floor(i / 11);
            const left = col < 5;
            const dot =
              digits[Number(padded[left ? 0 : 1])]?.[
                row * 5 + (left ? col : col - 6)
              ];
            const lit = done
              ? tick.has(`${col}:${row}`)
              : col !== 5 && dot === "1";
            return (
              <circle
                className="motion-safe:transition-opacity"
                cx={40.5 + col * 4.3}
                cy={48.8 + row * 4.3}
                key={`${col}:${row}`}
                opacity={lit ? 1 : 0.1}
                r={1.21}
              />
            );
          })}
        </svg>
      </div>
      <dl className="grid grid-cols-3 gap-2 border-foreground/20 border-t pt-3 text-xs">
        {[
          ["Transferred", transferred],
          ["Speed", done ? "Idle" : speed],
          ["Remaining", done ? "Done" : remaining],
        ].map(([key, value]) => (
          <div key={key} className="space-y-0.5">
            <dt className="text-[0.64rem] text-muted-foreground">{key}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
