import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import CountBadge from "../index";

describe("CountBadge", () => {
  it("exposes one true count announcement when the visual count is capped", () => {
    const { getByRole, getByText } = render(
      <CountBadge count={104} max={99} variant="count" />,
    );
    expect(getByRole("status")).toHaveTextContent("104 notifications");
    expect(
      getByText("99+", { exact: true }).closest("[aria-hidden='true']"),
    ).not.toBeNull();
  });

  it("renders without throwing", () => {
    const { container } = render(<CountBadge />);
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<CountBadge />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
