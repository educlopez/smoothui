import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import {
  ChartGrid,
  ChartLegend,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "../../chart";
import {
  days,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import AreaChart, { Area, PatternArea } from "../index";

const DATES = days(14);
const rows = DATES.map((date, i) => ({
  date,
  desktop: 400 + i * 20,
  mobile: i === 3 ? null : 200 + i * 15,
  refunds: -(20 + i),
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("AreaChart", () => {
  it("draws one filled area per series with the accessible group", () => {
    const { container } = render(
      <AreaChart aria-label="Visits by device" data={rows}>
        <ChartGrid />
        <Area dataKey="desktop" name="Desktop" />
        <Area dataKey="mobile" name="Mobile" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartTooltip />
        <ChartLegend />
      </AreaChart>,
    );
    expect(
      container.querySelector('[data-chart="area-chart"]'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="chart-area"]')).toHaveLength(
      2,
    );
    expect(container.querySelectorAll('[data-mark="area"]')).toHaveLength(2);
    expect(
      screen.getByRole("group", { name: "Visits by device" }),
    ).toBeInTheDocument();
  });

  it("announces stacked values and the missing one", () => {
    const { container } = render(
      <AreaChart data={rows} stacked>
        <Area dataKey="desktop" name="Desktop" />
        <Area dataKey="mobile" name="Mobile" />
      </AreaChart>,
    );
    pressKey(container, "Home");
    expect(liveRegionText(container)).toContain("Desktop 400");
    expect(liveRegionText(container)).toContain("Mobile 200");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toContain("Mobile –");
  });

  it("stacks to shares of 100% with expand", () => {
    const { container } = render(
      <AreaChart data={rows} stackOffset="expand" stacked>
        <Area dataKey="desktop" />
        <Area dataKey="mobile" />
        <ChartYAxis />
      </AreaChart>,
    );
    expect(container.querySelectorAll('[data-mark="area"]')).toHaveLength(2);
  });

  it("dips below zero for negative values", () => {
    const { container } = render(
      <AreaChart data={rows} hoveredIndex={0}>
        <Area dataKey="refunds" name="Refunds" />
      </AreaChart>,
    );
    expect(liveRegionText(container)).toContain("Refunds −20");
  });

  it("draws dither, pattern, gradient and value label options", () => {
    const { container } = render(
      <AreaChart data={rows} hoveredIndex={5}>
        <Area dataKey="desktop" dither />
        <Area
          dataKey="mobile"
          dither={{ cell: 4, color: "chart-3", gap: 1, relative: 1, tint: 0.2 }}
        />
        <Area dataKey="desktop" pattern="dots" showMarkers />
        <Area
          dashFromIndex={10}
          dataKey="desktop"
          fadeBottom={40}
          fadeEdges
          fadeValueLabels
          showValue
          valueLabelColor="chart-2"
          valueLabelFormatter={(v) => `${v}!`}
          valueLabelMaxCount={4}
        />
        <Area dataKey="desktop" fill="url(#x)" showLine={false} />
        <PatternArea
          dataKey="mobile"
          fadeBottom={30}
          fadeEdges
          pattern="grid"
        />
        <PatternArea dataKey="desktop" />
      </AreaChart>,
    );
    const dither = container.querySelectorAll('[data-mark="area-dither"]');
    expect(dither).toHaveLength(2);
    for (const path of dither) {
      expect(path.getAttribute("d")).toMatch(/^M/);
    }
    expect(container.querySelector('[data-mark="line-tail"]')).toBeTruthy();
    expect(container.textContent).toContain("660!");
    expect(container.querySelectorAll("pattern").length).toBeGreaterThan(1);
    expect(container.querySelectorAll("mask").length).toBeGreaterThan(1);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <AreaChart aria-label="Visits" data={rows} summary="Visits grow">
        <Area dataKey="desktop" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartLegend />
      </AreaChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
