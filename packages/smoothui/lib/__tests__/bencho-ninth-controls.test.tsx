import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import DimensionFrame from "../../components/dimension-frame";
import { IslandTimerRuler } from "../../components/dynamic-island/timer-ruler";
import { FoldToastStack } from "../../components/toast/fold-stack";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("types exact measurements, keeps the opposite edge fixed and restores cancelled input", () => {
  const change = vi.fn();
  const view = render(<DimensionFrame onResize={change} />);
  const height = view.container.querySelector(
    '[data-frame-dimension="height"]',
  );
  expect(height).not.toBeNull();
  if (!height) {
    throw new Error("Missing height measurement");
  }
  fireEvent.click(height);
  const input = screen.getByRole("textbox", { name: "Frame height" });
  expect(input).toHaveFocus();
  for (const draft of ["1", "10", "100"]) {
    fireEvent.change(input, { target: { value: draft } });
    expect(input).toHaveValue(draft);
  }
  fireEvent.keyDown(input, { key: "Enter" });
  expect(change).toHaveBeenLastCalledWith({ height: 100, width: 224 });
  const button = screen.getByRole("button", { name: /Edit frame height: 100/ });
  fireEvent.click(button);
  const edit = screen.getByRole("textbox", { name: "Frame height" });
  fireEvent.change(edit, { target: { value: "230" } });
  fireEvent.keyDown(edit, { key: "Escape" });
  expect(
    screen.getByRole("button", { name: /Edit frame height: 100/ }),
  ).toBeVisible();
  expect(change).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(screen.getByRole("button", { name: "Resize left" }), {
    key: "ArrowLeft",
    shiftKey: true,
  });
  expect(change).toHaveBeenLastCalledWith({ height: 100, width: 234 });
});

it("promotes a hovered queue edge without exposing background actions", () => {
  const called = vi.fn();
  const items = [
    {
      action: { label: "Read note", onClick: called },
      description: "Approve artwork",
      id: "proof",
      title: "Proof",
    },
    { description: "Delivery ready", id: "delivery", title: "Delivery" },
  ];
  function Queue() {
    const [notices, setNotices] = useState(items);
    return (
      <FoldToastStack
        items={notices}
        onDismiss={(id) =>
          setNotices((old) => old.filter((item) => item.id !== id))
        }
      />
    );
  }
  render(<Queue />);
  const edge = screen.getByRole("button", { name: "Bring Delivery to front" });
  fireEvent.pointerEnter(edge);
  fireEvent.pointerLeave(edge);
  fireEvent.focus(edge);
  fireEvent.click(edge);
  expect(
    screen.getByRole("button", { name: "Dismiss Delivery" }),
  ).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Read note" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Dismiss Delivery" }));
  fireEvent.click(screen.getByRole("button", { name: "Read note" }));
  expect(called).toHaveBeenCalledOnce();
});

it("moves the scale by keyboard, restores a cancelled drag and counts down from a deadline", () => {
  vi.useFakeTimers();
  render(<IslandTimerRuler initialMinutes={2} />);
  const slider = screen.getByRole("slider", { name: "Timer duration" });
  Object.assign(slider, { setPointerCapture: vi.fn() });
  fireEvent.keyDown(slider, { key: "End" });
  expect(slider).toHaveAttribute("aria-valuenow", "90");
  fireEvent.keyDown(slider, { key: "Home" });
  fireEvent.keyDown(slider, { key: "ArrowRight" });
  fireEvent.pointerDown(slider, { button: 0, clientX: 120, pointerId: 1 });
  fireEvent.pointerMove(slider, { clientX: 88, pointerId: 1 });
  expect(slider).toHaveAttribute("aria-valuenow", "6");
  fireEvent.pointerCancel(slider, { pointerId: 1 });
  expect(slider).toHaveAttribute("aria-valuenow", "2");
  fireEvent.click(screen.getByRole("button", { name: "Start timer" }));
  act(() => vi.advanceTimersByTime(1800));
  expect(screen.getByText("1:59")).toBeVisible();
  expect(slider).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(screen.getByRole("button", { name: "Cancel timer" }));
  expect(slider).toHaveAttribute("aria-disabled", "false");
});
