"use client";

import {
  AreaSparkline,
  BarSparkline,
  LineSparkline,
  type SparklineBaseProps,
} from "@repo/smoothui/components/sparkline";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

interface DayRow {
  day: Date;
  value: number;
}

const DAYS = 14;
const CROSSHAIR_OPTIONS = [
  { label: "Dashed", value: "dashed" },
  { label: "Solid", value: "solid" },
  { label: "Gradient", value: "gradient" },
  { label: "None", value: "none" },
] as const;

type CrosshairOption = (typeof CROSSHAIR_OPTIONS)[number]["value"];

/** A deterministic series: a trend, a weekly rhythm and a seeded wobble. */
const buildSeries = (
  base: number,
  trend: number,
  weekly: number,
  seed: number,
): DayRow[] =>
  Array.from({ length: DAYS }, (_, i) => {
    const weekday = (i + 1) % 7;
    const weekend = weekday === 0 || weekday === 6 ? -weekly : weekly * 0.4;
    const wobble = Math.sin((i + 1) * 2.1 + seed * 1.7) * base * 0.05;
    return {
      day: new Date(2026, 10, i + 1),
      value: Math.max(0, Math.round(base + trend * i + weekend + wobble)),
    };
  });

const lastOf = (rows: DayRow[]) => rows.at(-1)?.value ?? 0;

export const SparklineDemo = () => {
  const [seed, setSeed] = useState(0);
  const [crosshair, setCrosshair] = useState<CrosshairOption>("dashed");
  const revenue = useMemo(() => buildSeries(4200, 85, 380, seed), [seed]);
  const visitors = useMemo(
    () => buildSeries(12_800, 140, 2100, seed + 3),
    [seed],
  );
  const signups = useMemo(() => buildSeries(46, 1.2, 14, seed + 7), [seed]);

  const shared: Pick<SparklineBaseProps<DayRow>, "crosshair" | "dataKey"> = {
    crosshair: crosshair === "none" ? false : crosshair,
    dataKey: "value",
  };
  const currency = new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  });
  const count = new Intl.NumberFormat("en-US");

  const rows = [
    {
      chart: (
        <LineSparkline
          {...shared}
          aria-label="Daily revenue, last 14 days"
          data={revenue}
          endDot
          height={28}
          valueFormat={{
            currency: "USD",
            maximumFractionDigits: 0,
            style: "currency",
          }}
          width={96}
        />
      ),
      label: "Revenue",
      value: currency.format(lastOf(revenue)),
    },
    {
      chart: (
        <AreaSparkline
          {...shared}
          aria-label="Daily visitors, last 14 days"
          color="chart-2"
          data={visitors}
          height={28}
          width={96}
        />
      ),
      label: "Visitors",
      value: count.format(lastOf(visitors)),
    },
    {
      chart: (
        <BarSparkline
          {...shared}
          aria-label="Daily sign-ups, last 14 days"
          color="chart-3"
          data={signups}
          height={28}
          width={96}
        />
      ),
      label: "Sign-ups",
      value: count.format(lastOf(signups)),
    },
  ];

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <ul className="w-full max-w-sm divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map((row) => (
          <li
            className="flex items-center justify-between gap-4 px-4 py-3"
            key={row.label}
          >
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs">{row.label}</p>
              <p className="font-medium text-foreground text-sm tabular-nums">
                {row.value}
              </p>
            </div>
            {row.chart}
          </li>
        ))}
      </ul>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Crosshair"
          onValueChange={(value) => setCrosshair(value as CrosshairOption)}
          options={CROSSHAIR_OPTIONS}
          value={crosshair}
        />
        <DemoOptionButton onClick={() => setSeed((value) => value + 1)}>
          New data
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
};

export default SparklineDemo;
