import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import AILoader, { AI_LOADER_CYCLE_SECONDS } from "../index";

describe("AILoader", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<AILoader />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("exports a shared cycle length so variants stay in sync", () => {
    expect(AI_LOADER_CYCLE_SECONDS).toBeGreaterThan(0);
  });

  it("renders every variant with a status role", () => {
    for (const variant of ["dots", "bar", "grid"] as const) {
      const { container } = render(<AILoader variant={variant} />);
      expect(container.querySelector('[role="status"]')).not.toBeNull();
    }
  });

  it("always exposes a label to assistive tech", () => {
    render(<AILoader />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("uses the visible label when one is given", () => {
    render(<AILoader label="Thinking" />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Thinking$/);
  });

  it("keeps the changing timer out of the announced status", () => {
    render(<AILoader label="Thinking" showElapsed />);
    const timer = screen.getByRole("timer", { name: "Elapsed time" });
    expect(screen.getByRole("status")).not.toContainElement(timer);
    expect(screen.getAllByText("Thinking")).toHaveLength(1);
  });
});
