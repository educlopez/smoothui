import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import AnimatedStepper from "../index";

describe("AnimatedStepper", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <AnimatedStepper
        steps={[{ label: "Step 1" }, { label: "Step 2" }, { label: "Step 3" }]}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(
      <AnimatedStepper
        steps={[{ label: "Step 1" }, { label: "Step 2" }, { label: "Step 3" }]}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("moves focus with the active step and preserves fields in hidden panels", () => {
    const { getByRole } = render(
      <AnimatedStepper
        allowClickNavigation
        steps={[
          {
            content: <input aria-label="Order note" defaultValue="" />,
            label: "Ordered",
          },
          { content: <p>Packing complete</p>, label: "Packed" },
        ]}
      />,
    );
    const first = getByRole("tab", { name: /Ordered/ });
    const second = getByRole("tab", { name: /Packed/ });
    fireEvent.change(getByRole("textbox", { name: "Order note" }), {
      target: { value: "Leave at the door" },
    });
    first.focus();
    fireEvent.keyDown(first, { key: "End" });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("aria-selected", "true");
    const panel = getByRole("tabpanel", { name: /Packed/ });
    expect(panel.id).toBe(second.getAttribute("aria-controls"));
    fireEvent.keyDown(second, { key: "Home" });
    expect(first).toHaveFocus();
    expect(getByRole("textbox", { name: "Order note" })).toHaveValue(
      "Leave at the door",
    );
  });
});
