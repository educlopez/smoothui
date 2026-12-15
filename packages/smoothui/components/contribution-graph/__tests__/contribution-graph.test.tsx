import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import ContributionGraph from "../index";

describe("ContributionGraph", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<ContributionGraph />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<ContributionGraph />);
    expect(container).toBeInTheDocument();
  });

  it("uses UTC labels and reaches the last day of a 54-week grid", () => {
    render(<ContributionGraph showTooltips year={2028} />);

    const start = screen.getByRole("button", {
      name: "Saturday, January 1, 2028: No contributions",
    });
    const firstSunday = screen.getByRole("button", {
      name: "Sunday, January 2, 2028: No contributions",
    });
    const end = screen.getByRole("button", {
      name: "Sunday, December 31, 2028: No contributions",
    });

    expect(start.tabIndex).toBe(0);
    expect(end.tabIndex).toBe(-1);
    fireEvent.keyDown(start, { key: "End" });
    expect(end).toHaveFocus();
    expect(end.tabIndex).toBe(0);
    fireEvent.keyDown(end, { key: "Home" });
    expect(start).toHaveFocus();
    fireEvent.keyDown(start, { key: "ArrowDown" });
    expect(start).toHaveFocus();
    fireEvent.keyDown(start, { key: "ArrowRight" });
    expect(
      screen.getByRole("button", { name: /Saturday, January 8, 2028/ })
    ).toHaveFocus();
    fireEvent.keyDown(end, { key: "Home" });
    expect(firstSunday.tabIndex).toBe(-1);
  });
});
