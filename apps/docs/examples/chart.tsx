"use client";

import {
  ChartBrush,
  ChartBrushLayout,
  ChartCallout,
  type ChartDatum,
  ChartDeadline,
  ChartGrid,
  ChartLegend,
  type ChartMarker,
  ChartMarkers,
  ChartReferenceArea,
  ChartTooltip,
  ChartTrendLine,
  ChartXAxis,
  ChartYAxis,
} from "@repo/smoothui/components/chart";
import LineChart, { Line } from "@repo/smoothui/components/line-chart";
import { Rocket, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

interface UsageRow extends ChartDatum {
  date: Date;
  goal: number;
  users: number;
}

const DAYS = 91;
const START = new Date(2026, 8, 1);
const INCIDENT_FROM = 40;
const INCIDENT_TO = 43;
const RECORD_DAY = 72;
const BRUSH_OPTIONS = [
  { label: "On", value: "on" },
  { label: "Off", value: "off" },
] as const;

const dayAt = (day: number) =>
  new Date(START.getFullYear(), START.getMonth(), START.getDate() + day);

/** Daily active users over a quarter: growth, weekend dips, an incident and a record after a release. */
const rows: UsageRow[] = Array.from({ length: DAYS }, (_, day) => {
  const date = dayAt(day);
  const weekday = date.getDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.78 : 1;
  const incident = day >= INCIDENT_FROM && day <= INCIDENT_TO ? 0.7 : 1;
  const record = day === RECORD_DAY ? 1.22 : 1;
  const wave = 1 + Math.sin(day * 0.5) * 0.03;
  return {
    date,
    goal: 9000 + day * 45,
    users: Math.round((8200 + day * 62) * weekend * incident * record * wave),
  };
});

const markers: ChartMarker[] = [
  {
    date: dayAt(INCIDENT_FROM),
    description: "Sign-in errors for 3 days",
    icon: <TriangleAlert aria-hidden="true" className="size-3.5" />,
    title: "Auth incident",
  },
  {
    date: dayAt(RECORD_DAY - 9),
    description: "Shared workspaces",
    icon: <Rocket aria-hidden="true" className="size-3.5" />,
    title: "Release 4.2",
  },
];

export const ChartDemo = () => {
  const [brush, setBrush] = useState<"on" | "off">("on");

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <ChartBrushLayout
        brushStrip={(layout) => (
          <LineChart
            aria-label="Daily active users, whole quarter"
            data={rows}
            height={56}
            interactive={false}
            margin={{ bottom: 4, left: 8, right: 8, top: 4 }}
          >
            <Line
              dataKey="users"
              name="Users"
              showHighlight={false}
              strokeWidth={1.5}
            />
            <ChartBrush
              onSelectionChange={layout.onBrushSelectionChange}
              selection={layout.brushSelection ?? undefined}
            />
          </LineChart>
        )}
        className="w-full max-w-2xl"
        data={rows}
        enabled={brush === "on"}
        height={56}
      >
        {(layout) => (
          <LineChart
            aria-label="Daily active users against goal, September to November 2026"
            aspectRatio="16 / 9"
            data={rows}
            margin={{ top: 40 }}
            summary="Daily active users grow through the quarter, drop during a three-day auth incident in October and hit a record two days after release 4.2."
            valueFormat={{ maximumFractionDigits: 0 }}
            xDomain={layout.xDomain}
            xDomainSlotCount={layout.xDomainSlotCount}
          >
            <ChartGrid />
            <ChartReferenceArea
              fill="negative"
              fillOpacity={0.08}
              x1={dayAt(INCIDENT_FROM)}
              x2={dayAt(INCIDENT_TO)}
            />
            <ChartDeadline
              date={dayAt(DAYS - 6)}
              label="Code freeze"
              labelPosition="bottom"
            />
            <Line dataKey="users" name="Active users" />
            <Line
              color="comparison"
              dataKey="goal"
              name="Goal"
              showHighlight={false}
              strokeDasharray="2 4"
              strokeWidth={1.5}
            />
            <ChartTrendLine dataKey="users" strokeStyle="dashed" />
            <ChartCallout
              dataKey="users"
              direction="left"
              label="Record day"
              x={dayAt(RECORD_DAY)}
            />
            <ChartMarkers items={markers} />
            <ChartXAxis />
            <ChartYAxis />
            <ChartTooltip />
            <ChartLegend />
          </LineChart>
        )}
      </ChartBrushLayout>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Brush"
          onValueChange={(value) => setBrush(value === "off" ? "off" : "on")}
          options={BRUSH_OPTIONS}
          value={brush}
        />
      </DemoOptionsPanel>
    </div>
  );
};

export default ChartDemo;
