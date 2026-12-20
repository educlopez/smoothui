import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import Dock from "../index";

describe("Dock", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <Dock
        items={[
          { icon: <span>A</span>, id: "one", label: "One" },
          { active: true, icon: <span>B</span>, id: "two", label: "Two" },
          { icon: <span>C</span>, id: "three", label: "Three" },
        ]}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders the dock as a named navigation landmark", () => {
    const { getByRole } = render(
      <Dock
        items={[
          { icon: <span>A</span>, id: "one", label: "One" },
          { active: true, icon: <span>B</span>, id: "two", label: "Two" },
          { icon: <span>C</span>, id: "three", label: "Three" },
        ]}
      />,
    );
    expect(
      getByRole("navigation", { name: "Application dock" }),
    ).toBeInTheDocument();
  });

  it("renders vertically with labels shown", () => {
    const { container } = render(
      <Dock
        items={[
          { icon: <span>A</span>, id: "one", label: "One" },
          { icon: <span>B</span>, id: "two", label: "Two" },
        ]}
        orientation="vertical"
        showLabels
      />,
    );
    expect(container).toBeInTheDocument();
  });
});
