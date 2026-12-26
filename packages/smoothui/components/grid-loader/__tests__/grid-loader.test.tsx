import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import GridLoader from "../index";

describe("GridLoader", () => {
  it("names the loaded operation and clamps oversized gaps", () => {
    const { getByRole } = render(
      <GridLoader gap={50} label="Searching files" size={18} static />,
    );
    const status = getByRole("status", { name: "Searching files" });
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(9);
    expect(status).toHaveStyle({
      gap: "7.5px",
    });
  });
  it("has no accessibility violations", async () => {
    const { container } = render(<GridLoader />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<GridLoader />);
    expect(container).toBeInTheDocument();
  });
});
