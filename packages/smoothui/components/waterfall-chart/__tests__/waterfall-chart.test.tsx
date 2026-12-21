import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Bar, BarXAxis, BarYAxis } from "../../bar-chart";
import { ChartTooltip } from "../../chart";
import {
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import WaterfallChart, { useWaterfallTooltipRows } from "../index";
import { waterfallData } from "../waterfall-data";

const rows = [
  { name: "Opening", total: true, value: 1000 },
  { name: "Sales", value: 400 },
  { name: "Refunds", value: -150 },
  { name: "Fees", value: "n/a" },
  { name: "Closing", total: true },
];

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("waterfallData", () => {
  it("runs a total and marks each kind", () => {
    const out = waterfallData(rows);
    expect(out.map((r) => [r.waterfallStart, r.waterfallEnd])).toEqual([
      [0, 1000],
      [1000, 1400],
      [1400, 1250],
      [1250, 1250],
      [0, 1250],
    ]);
    expect(out.map((r) => r.waterfallKind)).toEqual([
      "total",
      "increase",
      "decrease",
      "increase",
      "total",
    ]);
    expect(out[2].waterfallColor).toBe("negative");
  });

  it("reads custom keys and colours", () => {
    const out = waterfallData([{ amount: -5, isSum: false }, { isSum: true }], {
      colors: { decrease: "chart-4", total: "chart-2" },
      totalKey: "isSum",
      valueKey: "amount",
    });
    expect(out[0].waterfallColor).toBe("chart-4");
    expect(out[1]).toMatchObject({
      waterfallColor: "chart-2",
      waterfallEnd: -5,
    });
  });
});

describe("WaterfallChart", () => {
  function TooltipRows() {
    const rowsFor = useWaterfallTooltipRows({ waterfallChange: "Delta" });
    return <ChartTooltip rows={rowsFor} />;
  }

  it("draws one floating bar per step and announces changes and totals", () => {
    const { container } = render(
      <WaterfallChart aria-label="Cash bridge" data={rows}>
        <BarXAxis />
        <BarYAxis />
        <TooltipRows />
      </WaterfallChart>,
    );
    expect(
      container.querySelector('[data-chart="waterfall-chart"]'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[data-mark="bar"]')).toHaveLength(5);
    pressKey(container, "Home");
    expect(liveRegionText(container)).toBe("Opening: Total 1,000");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toBe("Refunds: Change −150");
    expect(container.textContent).toContain("Delta");
    pressKey(container, "End");
    expect(liveRegionText(container)).toBe("Closing: Total 1,250");
  });

  it("translates its strings and takes custom bars", () => {
    const { container } = render(
      <WaterfallChart
        colors={{ increase: "chart-3" }}
        data={rows}
        hoveredIndex={1}
        messages={{ waterfallChange: "Cambio" }}
      >
        <Bar
          baseKey="waterfallStart"
          colorKey="waterfallColor"
          dataKey="waterfallEnd"
          pattern="dots"
        />
      </WaterfallChart>,
    );
    expect(liveRegionText(container)).toBe("Sales: Cambio 400");
  });

  it("passes dither and fill to the default bars", () => {
    const { container } = render(<WaterfallChart data={rows} dither />);
    expect(
      container.querySelectorAll('[data-slot="chart-bar-dither"]').length,
    ).toBe(5);
    const filled = render(<WaterfallChart data={rows} fill="url(#hatch)" />);
    expect(filled.container.querySelector('[data-mark="bar"]')).toHaveAttribute(
      "fill",
      "url(#hatch)",
    );
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <WaterfallChart aria-label="Bridge" data={rows} summary="Cash grows">
        <BarXAxis />
        <BarYAxis />
      </WaterfallChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
    expect(screen.getByRole("group", { name: "Bridge" })).toBeInTheDocument();
  });
});
