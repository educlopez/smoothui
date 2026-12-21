import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ChartCenterStat } from "../chart-center-stat";

/** Width of one character at 1px font size, so a measured span is `length × size × CHAR`. */
const CHAR = 0.6;
const BOX = 60;

function fontSizeOf(el: HTMLElement): number {
  return Number.parseFloat(el.style.fontSize) || 16;
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.dataset.slot === "chart-center-stat" ? BOX : 0;
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.dataset.slot === "chart-center-stat" ? BOX : 0;
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.dataset.slot === "chart-center-stat-label" ? 12 : 0;
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const width =
        this.dataset.slot === "chart-center-stat"
          ? BOX
          : (this.textContent ?? "").length * fontSizeOf(this) * CHAR;
      return {
        bottom: 0,
        height: 0,
        left: 0,
        right: width,
        toJSON: () => ({}),
        top: 0,
        width,
        x: 0,
        y: 0,
      } as DOMRect;
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

const valueEl = (container: HTMLElement) =>
  container.querySelector(
    '[data-slot="chart-center-stat-value"]',
  ) as HTMLElement;

describe("ChartCenterStat", () => {
  it("keeps a short value at full size and reads it to assistive tech", () => {
    const { container } = render(
      <ChartCenterStat label="Visitors" radius={60} value="482" />,
    );
    const value = valueEl(container);
    expect(value).toHaveAttribute("data-fit", "full");
    expect(value).toHaveAttribute("aria-hidden", "true");
    expect(value).not.toHaveAttribute("title");
    expect(screen.getByText("482", { selector: ".sr-only" })).toBeTruthy();
    expect(screen.getByText("Visitors")).toBeInTheDocument();
  });

  it("switches to the compact form when the full value does not fit", () => {
    const { container } = render(
      <ChartCenterStat
        compactValue="48.3K"
        label="Revenue"
        labelPosition="above"
        radius={60}
        value="$48,300.00 total"
      />,
    );
    const value = valueEl(container);
    expect(value).toHaveAttribute("data-fit", "compact");
    expect(value).toHaveTextContent("48.3K");
    expect(value).toHaveAttribute("title", "$48,300.00 total");
  });

  it("truncates when neither form fits", () => {
    const { container, rerender } = render(
      <ChartCenterStat
        compactValue="a very long compact value"
        radius={60}
        value="an even longer full value text"
      />,
    );
    expect(valueEl(container)).toHaveAttribute("data-fit", "truncated");
    rerender(
      <ChartCenterStat radius={60} value="an even longer full value text" />,
    );
    expect(valueEl(container)).toHaveAttribute("data-fit", "truncated");
  });

  it("skips the fit when turned off and renders custom content", () => {
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <ChartCenterStat
        adornment={<span>icon</span>}
        fit={false}
        inset={2}
        radius={40}
        ref={ref}
        value="12"
      />,
    );
    expect(valueEl(container)).not.toHaveAttribute("data-fit");
    expect(ref.current).toBe(container.firstChild);
    const callback = vi.fn();
    rerender(
      <ChartCenterStat radius={40} ref={callback}>
        <p>Custom</p>
      </ChartCenterStat>,
    );
    expect(screen.getByText("Custom")).toBeInTheDocument();
    expect(callback).toHaveBeenCalled();
    expect(valueEl(container)).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <ChartCenterStat label="Visitors" radius={60} value="482" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
