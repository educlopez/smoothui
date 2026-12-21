import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render, screen } from "../../../test-utils/render";
import PriceFlow from "../index";

describe("PriceFlow", () => {
  it("renders without throwing", () => {
    const { container } = render(<PriceFlow value={42} />);
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<PriceFlow value={42} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("announces only the current value without truncating extra digits", () => {
    const { rerender } = render(<PriceFlow value={99} />);
    rerender(<PriceFlow value={128.5} />);
    expect(screen.getByText("128.5")).toHaveClass("sr-only");
    const incoming = Array.from(
      document.querySelectorAll('[aria-hidden="true"] span > span:last-child'),
    );
    expect(incoming.map((digit) => digit.textContent).join("")).toBe("128.5");
  });
});
