"use client";

import AreaChart, { Area } from "@repo/smoothui/components/area-chart";
import {
  areaPath,
  ChartGrid,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
  resolveCurve,
  useChart,
  useSeriesPoints,
} from "@repo/smoothui/components/chart";
import ChartDitherPattern, {
  type DitherMatrixSize,
} from "@repo/smoothui/components/chart-dither-pattern";
import { useId, useMemo, useState } from "react";
import {
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

interface UsageRow {
  date: Date;
  requests: number;
}

const DAYS = 30;
const MATRIX_OPTIONS = [
  { label: "8 x 8", value: "8" },
  { label: "4 x 4", value: "4" },
] as const;

/** API requests per day: steady growth, quieter weekends, one launch spike. */
const rows: UsageRow[] = Array.from({ length: DAYS }, (_, day) => {
  const date = new Date(2026, 10, day + 1);
  const weekday = date.getDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.64 : 1;
  const launch = day === 17 ? 1.45 : 1;
  const wave = 1 + Math.sin(day * 0.6) * 0.05;
  return {
    date,
    requests: Math.round((38_000 + day * 1200) * weekend * launch * wave),
  };
});

/** A custom part: the area under a series, painted with any fill. */
const DitherFill = ({ dataKey, fill }: { dataKey: string; fill: string }) => {
  const chart = useChart();
  const points = useSeriesPoints(dataKey);
  return (
    <path
      clipPath={`url(#${chart.revealClipId})`}
      d={areaPath(points, resolveCurve("monotone"), true)}
      fill={fill}
    />
  );
};

export const ChartDitherPatternDemo = () => {
  const id = useId().replaceAll(":", "");
  const [cell, setCell] = useState(3);
  const [matrix, setMatrix] = useState<DitherMatrixSize>(8);
  const data = useMemo(() => rows, []);

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <AreaChart
          aria-label="API requests per day, November 2026"
          aspectRatio="16 / 9"
          data={data}
          summary="Requests grow through the month, dip every weekend and spike on launch day, November 18."
          valueFormat={{ maximumFractionDigits: 0 }}
        >
          <ChartDitherPattern
            cell={cell}
            color="chart-1"
            id={`${id}-dither`}
            matrix={matrix}
          />
          <ChartGrid />
          <DitherFill dataKey="requests" fill={`url(#${id}-dither)`} />
          <Area dataKey="requests" fillOpacity={0} name="Requests" />
          <ChartXAxis />
          <ChartYAxis />
          <ChartTooltip />
        </AreaChart>
      </div>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Cell"
          max={8}
          min={2}
          onChange={(event) => setCell(Number(event.target.value))}
          unit="px"
          value={cell}
        />
        <DemoOptionSelect
          label="Matrix"
          onValueChange={(value) => setMatrix(Number(value) === 4 ? 4 : 8)}
          options={MATRIX_OPTIONS}
          value={String(matrix)}
        />
      </DemoOptionsPanel>
    </div>
  );
};

export default ChartDitherPatternDemo;
