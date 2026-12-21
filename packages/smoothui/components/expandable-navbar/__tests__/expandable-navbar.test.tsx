import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import ExpandableNavbar, { type ExpandableNavbarItem } from "../index";

const items: ExpandableNavbarItem[] = [
  { id: "home", label: "Home", panel: <p>Home panel</p> },
  { id: "about", label: "About", panel: <p>About panel</p> },
];

describe("ExpandableNavbar", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<ExpandableNavbar items={items} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<ExpandableNavbar items={items} />);
    expect(container).toBeInTheDocument();
  });

  it("renders with a controlled open panel without throwing", () => {
    const { container } = render(
      <ExpandableNavbar items={items} openId="about" />,
    );
    expect(container).toBeInTheDocument();
  });

  it("only mounts a panel link once and returns focus to its trigger with Escape", () => {
    const { getByRole, queryByRole, container } = render(
      <ExpandableNavbar
        items={[
          {
            id: "home",
            label: "Home",
            panel: (
              <a href="/overview" id="overview">
                Overview
              </a>
            ),
          },
        ]}
      />,
    );
    const trigger = getByRole("button", { name: "Home" });
    expect(queryByRole("link")).toBeNull();
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const link = getByRole("link", { name: "Overview" });
    expect(container.querySelectorAll("#overview")).toHaveLength(1);
    expect(link).toHaveFocus();
    fireEvent.keyDown(link, { key: "Escape" });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(queryByRole("link")).toBeNull();
  });
});
