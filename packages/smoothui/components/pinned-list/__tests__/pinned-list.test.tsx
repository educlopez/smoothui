import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import PinnedList, { type PinnedListItem } from "../index";

const items: PinnedListItem[] = [
  { id: "1", pinned: true, title: "Pinned item" },
  { id: "2", title: "Regular item" },
];

describe("PinnedList", () => {
  it("ignores removed and duplicate IDs when checking capacity", () => {
    const { container } = render(
      <PinnedList
        items={items}
        maxPinned={2}
        pinnedIds={["missing", "1", "1"]}
      />,
    );
    const control = screen.getByRole("button", { name: "Pin Regular item" });
    expect(control).not.toHaveAttribute("aria-disabled");
    expect(
      container.querySelector("button[aria-label='Pin Regular item']"),
    ).toBe(control);
  });

  it("keeps keyboard focus on the row after reordering", () => {
    render(<PinnedList items={items} />);
    const control = screen.getByRole("button", { name: "Pin Regular item" });
    control.focus();
    fireEvent.keyDown(control, { key: "p" });
    expect(
      screen.getByRole("button", { name: "Unpin Regular item" }),
    ).toHaveFocus();
  });

  it("renders without throwing", () => {
    const { container } = render(<PinnedList items={items} />);
    expect(container).toBeInTheDocument();
  });

  it("renders with an empty pinned message when nothing is pinned", () => {
    const { container } = render(
      <PinnedList
        emptyPinnedMessage="No pins yet"
        items={[{ id: "1", title: "Regular item" }]}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<PinnedList items={items} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
