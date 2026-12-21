import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ChartLegend, ChartTooltip, ChartXAxis, ChartYAxis } from "../../chart";
import {
  days,
  liveRegionText,
  mockReducedMotion,
  pressKey,
} from "../../chart/__tests__/chart-test-utils";
import LineChart from "../../line-chart";
import ProfitLossLine, {
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
  profitLossColor,
} from "../index";

const DATES = days(10);
const rows = DATES.map((date, i) => ({
  balance: [120, 80, 20, -40, -90, -30, 15, 60, -10, 140][i],
  date,
}));

let restore: () => void;
beforeEach(() => {
  restore = mockReducedMotion();
});
afterEach(() => {
  restore();
});

describe("profitLossColor", () => {
  it("picks the side of the baseline", () => {
    expect(profitLossColor(0)).toBe("positive");
    expect(profitLossColor(-1)).toBe("negative");
    expect(profitLossColor(5, 10)).toBe("negative");
  });
});

describe("ProfitLossLine", () => {
  it("draws the profit and loss sides of one line", () => {
    const { container } = render(
      <LineChart aria-label="Balance" data={rows}>
        <ProfitLossLine dataKey="balance" name="Balance" />
        <ChartXAxis />
        <ChartYAxis />
        <ChartTooltip />
        <ChartLegend />
        <ProfitLossLegend />
      </LineChart>,
    );
    expect(
      container.querySelector('[data-slot="chart-profit-loss-line"]'),
    ).toBeTruthy();
    expect(container.querySelector('[data-mark="profit"]')).toBeTruthy();
    expect(container.querySelector('[data-mark="loss"]')).toBeTruthy();
    // Areas are opt-in through the fills.
    expect(container.querySelector('[data-mark="profit-area"]')).toBeNull();
    pressKey(container, "Home");
    expect(liveRegionText(container)).toContain("Balance 120");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    pressKey(container, "ArrowRight");
    expect(liveRegionText(container)).toContain("Balance −40");
    const swatch = container.querySelector(
      '[data-slot="chart-legend-marker"]',
    ) as HTMLElement;
    expect(swatch.style.backgroundImage).toContain("linear-gradient");
  });

  it("takes a baseline, custom roles, fills and curve", () => {
    const { container } = render(
      <LineChart data={rows} hoveredIndex={4}>
        <ProfitLossLine
          baseline={50}
          curve="monotone"
          dataKey="balance"
          fadeEdges
          negativeColor="chart-4"
          negativeFill="url(#loss)"
          positiveColor="chart-2"
          positiveFill="none"
          strokeWidth={3}
        />
      </LineChart>,
    );
    expect(container.querySelector('[data-mark="loss-area"]')).toHaveAttribute(
      "fill",
      "url(#loss)",
    );
    expect(container.querySelector('[data-mark="profit-area"]')).toBeTruthy();
    expect(container.querySelector("mask")).toBeTruthy();
  });

  it("dims the other side when a legend item is hovered", () => {
    const onHoverChange = vi.fn();
    const { container } = render(
      <ProfitLossLegendHoverProvider>
        <LineChart data={rows}>
          <ProfitLossLine dataKey="balance" />
          <ProfitLossLegend
            align="center"
            lossLabel="Pérdida"
            onHoverChange={onHoverChange}
            profitLabel="Ganancia"
          />
        </LineChart>
      </ProfitLossLegendHoverProvider>,
    );
    const loss = screen.getByText("Pérdida");
    fireEvent.pointerEnter(loss);
    expect(onHoverChange).toHaveBeenLastCalledWith(1);
    expect(loss).toHaveAttribute("data-hovered", "true");
    expect(screen.getByText("Ganancia")).toHaveClass("opacity-50");
    fireEvent.pointerLeave(loss);
    expect(onHoverChange).toHaveBeenLastCalledWith(null);
    expect(container.querySelector('[data-mark="profit"]')).toBeTruthy();
  });

  it("follows a controlled legend index outside a chart", () => {
    render(<ProfitLossLegend align="end" hoveredIndex={0} />);
    expect(screen.getByText("Profit")).toHaveAttribute("data-hovered", "true");
    expect(screen.getByText("Loss")).toHaveClass("opacity-50");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <LineChart aria-label="Balance" data={rows} summary="Ends in profit">
        <ProfitLossLine dataKey="balance" />
        <ChartXAxis />
        <ChartYAxis />
        <ProfitLossLegend />
      </LineChart>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
