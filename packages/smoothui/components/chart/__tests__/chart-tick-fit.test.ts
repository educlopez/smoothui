import { describe, expect, it } from "vitest";
import {
  balanceLabelLines,
  estimateLabelWidth,
  fitXTicks,
  fitYTicks,
} from "../chart-tick-fit";

const ES_TICKS = [0, 50, 100, 150, 200, 250, 300].map((k, i) => ({
  pixel: (i * 545) / 6,
  text: k === 0 ? "0 US$" : `${k} mil US$`,
}));

describe("fitXTicks", () => {
  it("thins long locale labels at an even stride and keeps the last one", () => {
    const kept = fitXTicks(ES_TICKS, 545).map((t) => t.text);
    expect(kept).toEqual([
      "0 US$",
      "100 mil US$",
      "200 mil US$",
      "300 mil US$",
    ]);
  });

  it("keeps every label inside the plot", () => {
    for (const tick of fitXTicks(ES_TICKS, 545)) {
      const w = estimateLabelWidth(tick.text);
      let left = tick.pixel - w / 2;
      if (tick.anchor === "start") {
        left = tick.pixel;
      } else if (tick.anchor === "end") {
        left = tick.pixel - w;
      }
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + w).toBeLessThanOrEqual(545);
    }
  });

  it("leaves labels that already fit alone", () => {
    const ticks = [0, 1, 2, 3].map((i) => ({ pixel: i * 100, text: "Q1" }));
    expect(fitXTicks(ticks, 300)).toHaveLength(4);
  });
});

describe("fitYTicks", () => {
  it("drops ticks closer than a line", () => {
    const ticks = [0, 1, 2, 3, 4].map((i) => ({
      pixel: 100 - i * 10,
      text: String(i),
    }));
    expect(fitYTicks(ticks).map((t) => t.text)).toEqual(["0", "2", "4"]);
  });
});

describe("balanceLabelLines", () => {
  it("splits at the space that balances two lines", () => {
    expect(balanceLabelLines("New customers")).toEqual(["New", "customers"]);
    expect(balanceLabelLines("Churn")).toEqual(["Churn"]);
  });
});
