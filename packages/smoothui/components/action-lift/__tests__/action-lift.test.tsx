import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import ActionLift from "../index";

const actions = [
  { disabled: true, label: "Unavailable", value: "unavailable" },
  { label: "New invoice", value: "invoice" },
];

it("focuses the first enabled card and restores focus on Escape", () => {
  render(
    <ActionLift actions={actions} onAction={vi.fn()}>
      <a href="#invoice">Invoice summary</a>
    </ActionLift>,
  );
  const summary = screen.getByRole("link", { name: "Invoice summary" });
  const trigger = screen.getByRole("button", { name: "Quick actions" });
  fireEvent.click(trigger);
  const card = screen.getByRole("button", { name: "New invoice" });
  expect(document.activeElement).toBe(card);
  expect(summary.closest("[inert]")).not.toBeNull();
  fireEvent.keyDown(card, { key: "Escape" });
  expect(document.activeElement).toBe(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(summary.closest("[inert]")).toBeNull();
});

it("selects a value once and disables the launcher if no action is available", () => {
  const select = vi.fn();
  const { rerender } = render(
    <ActionLift actions={actions} onAction={select} />,
  );
  const trigger = screen.getByRole("button", { name: "Quick actions" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "New invoice" }));
  expect(select).toHaveBeenCalledExactlyOnceWith("invoice");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  rerender(<ActionLift actions={[]} onAction={select} />);
  expect(trigger.hasAttribute("disabled")).toBe(true);
});
