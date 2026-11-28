import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import DynamicIsland from "../index";

describe("DynamicIsland", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<DynamicIsland />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<DynamicIsland />);
    expect(container).toBeInTheDocument();
  });

  it("keeps the controlled view until the caller changes it", () => {
    const onViewChange = vi.fn();
    render(<DynamicIsland onViewChange={onViewChange} view="idle" />);
    const ring = screen.getByRole("button", { name: "ring" });
    fireEvent.click(ring);
    expect(onViewChange).toHaveBeenCalledWith("ring");
    expect(ring).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "idle" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });
});
