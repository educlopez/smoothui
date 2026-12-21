"use client";

import { PatternPreset, useChartId } from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import LiveLineChart, {
  LiveGrid,
  LiveLine,
  type LiveLinePoint,
  LiveXAxis,
  LiveYAxis,
} from "@repo/smoothui/components/live-line-chart";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

/** Seconds of history drawn on first paint, and the most kept afterwards. */
const HISTORY_SECONDS = 40;
const BASELINE = 1240;

/** Requests per second: a slow wave plus jitter, drifting toward `BASELINE`. */
const nextReading = (previous: number, tick: number) => {
  const wave = Math.sin(tick / 9) * 60;
  const jitter = Math.sin(tick * 12.9898) * 28;
  return Math.round(previous + (BASELINE + wave - previous) * 0.3 + jitter);
};

const seedHistory = (now: number): LiveLinePoint[] => {
  const points: LiveLinePoint[] = [];
  let value = BASELINE;
  for (let second = HISTORY_SECONDS; second > 0; second--) {
    value = nextReading(value, -second);
    points.push({ time: now - second, value });
  }
  return points;
};

export const LiveLineChartDemo = () => {
  const reduced = useReducedMotion() === true;
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [feeding, setFeeding] = useState(true);
  const tick = useRef(0);
  const fx = useChartEffect();
  const fillId = useChartId("live-demo");
  const textured = fx.effect === "dither" || fx.effect === "pattern";

  // History starts on the client, so the server never renders a clock time.
  useEffect(() => {
    setData(seedHistory(Date.now() / 1000));
  }, []);

  // A new reading every second; it stops under reduced motion or when the feed is stopped.
  useEffect(() => {
    if (reduced || !feeding) {
      return;
    }
    const id = window.setInterval(() => {
      tick.current += 1;
      setData((points) => {
        const now = Date.now() / 1000;
        const last = points.at(-1)?.value ?? BASELINE;
        const next = { time: now, value: nextReading(last, tick.current) };
        return [...points.filter((p) => p.time > now - HISTORY_SECONDS), next];
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [reduced, feeding]);

  const latest = data.at(-1)?.value ?? BASELINE;

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <LiveLineChart
          aria-label="API requests per second, live"
          aspectRatio="16 / 9"
          data={data}
          key={fx.key}
          status={data.length ? "ready" : "loading"}
          summary="Requests per second over the last 30 seconds, updated every second."
          value={latest}
          valueFormat={{ maximumFractionDigits: 0 }}
        >
          <LiveGrid />
          {fx.effect === "dither" ? (
            <ChartDitherPattern
              cell={3}
              color="chart-1"
              from={0.4}
              id={`${fillId}-fill`}
              kind="flat"
            />
          ) : null}
          {fx.effect === "pattern" ? (
            <PatternPreset
              color="chart-1"
              id={`${fillId}-fill`}
              opacity={0.5}
              preset="vertical-dense"
            />
          ) : null}
          {textured ? (
            <LiveLine fill={`url(#${fillId}-fill)`} stroke="chart-1" />
          ) : (
            <LiveLine momentumColors />
          )}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <LiveXAxis />
          <LiveYAxis />
        </LiveLineChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionButton onClick={() => setFeeding((value) => !value)}>
          {feeding ? "Stop feed" : "Start feed"}
        </DemoOptionButton>
        <DemoOptionButton
          onClick={() => setData(seedHistory(Date.now() / 1000))}
        >
          Reset
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
};

export default LiveLineChartDemo;
