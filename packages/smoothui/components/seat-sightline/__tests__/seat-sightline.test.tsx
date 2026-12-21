import "@testing-library/jest-dom/vitest";

import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SeatSightline from "..";

const calls = vi.hoisted(() => ({ drawAt: vi.fn() }));
vi.mock("../cinema", () => ({
  Cinema: ({
    look,
  }: {
    look: { on: (event: "change", cb: (v: number) => void) => () => void };
  }) => {
    useEffect(() => look.on("change", (value) => calls.drawAt(value)), [look]);
    return null;
  },
}));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => true,
}));

const pointer = (clientX: number, clientY: number) => ({
  button: 0,
  clientX,
  clientY,
  isPrimary: true,
  pointerId: 1,
});

const cell = (row: string, seat: number) =>
  screen.getByRole("button", {
    name: new RegExp(`^Row ${row}, seat ${seat}$`),
  });
const selected = (value: string) => screen.getByText(value);

const setRect = (
  target: Element,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue(
    new DOMRect(x, y, w, h),
  );
};

beforeEach(() => {
  calls.drawAt.mockClear();
});

describe("SeatSightline", () => {
  it("shows a proposed pair without changing the order until drop", () => {
    const onPairChange = vi.fn();
    render(<SeatSightline onPairChange={onPairChange} title="Afterlight" />);
    const from = cell("G", 9);
    const stage = from.closest("[data-seat-sightline]");
    if (!stage) {
      throw new Error("Missing stage");
    }
    const map = screen.getByRole("group", { name: "Seat map" });
    setRect(stage, 0, 0, 420, 400);
    setRect(map, 20, 20, 380, 290);
    setRect(from, 230, 190, 20, 20);
    setRect(cell("G", 10), 250, 190, 20, 20);
    setRect(cell("E", 5), 110, 110, 20, 20);
    setRect(cell("E", 6), 130, 110, 20, 20);
    Object.defineProperty(stage, "setPointerCapture", { value: vi.fn() });

    fireEvent.pointerDown(from, pointer(240, 200));
    fireEvent.pointerMove(stage, pointer(120, 120));
    expect(screen.getByText("Row E · 5–6")).toBeInTheDocument();
    expect(selected("Row G · Seats 9–10")).toBeInTheDocument();
    fireEvent.pointerCancel(stage, pointer(120, 120));
    expect(onPairChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(from, pointer(240, 200));
    fireEvent.pointerMove(stage, pointer(410, 350));
    expect(screen.queryByText("Row G · 9–10")).not.toBeInTheDocument();
    fireEvent.pointerUp(stage, pointer(410, 350));
    expect(onPairChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(from, pointer(240, 200));
    fireEvent.pointerMove(stage, pointer(120, 120));
    fireEvent.pointerUp(stage, pointer(120, 120));
    expect(selected("Row E · Seats 5–6")).toBeInTheDocument();
    expect(onPairChange).toHaveBeenCalledExactlyOnceWith({ column: 4, row: 4 });
    expect(cell("E", 5)).toHaveFocus();
  });

  it("navigates and books with the keyboard, pans, and keeps the selected row on return", () => {
    const onBook = vi.fn();
    render(
      <SeatSightline onBook={onBook} subtitle="Hall 3" title="Afterlight" />,
    );
    const start = cell("G", 9);
    fireEvent.keyDown(start, { key: "ArrowUp" });
    expect(cell("F", 9)).toHaveFocus();
    fireEvent.click(cell("F", 9), { detail: 0 });
    fireEvent.keyDown(cell("F", 9), { key: "ArrowLeft" });
    fireEvent.keyDown(cell("F", 8), { key: "ArrowRight" });
    fireEvent.keyDown(cell("F", 9), { key: "ArrowDown" });
    expect(start).toHaveFocus();
    expect(selected("Row F · Seats 9–10")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /book seats/i }));
    expect(onBook).toHaveBeenCalledExactlyOnceWith({ column: 8, row: 5 });

    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    const view = screen.getByRole("region", { name: /auditorium view/i });
    const stage = view.closest("[data-seat-sightline]");
    if (!stage) {
      throw new Error("Missing stage");
    }
    Object.defineProperty(stage, "setPointerCapture", { value: vi.fn() });
    fireEvent.keyDown(view, { key: "ArrowRight" });
    expect(calls.drawAt).toHaveBeenLastCalledWith(0.2);
    fireEvent.pointerDown(view, pointer(100, 100));
    fireEvent.pointerMove(stage, pointer(300, 100));
    fireEvent.pointerUp(stage, pointer(300, 100));
    expect(calls.drawAt).toHaveBeenLastCalledWith(-1);
    fireEvent.click(screen.getByRole("button", { name: "Seats" }));
    expect(calls.drawAt).toHaveBeenLastCalledWith(0);
    expect(selected("Row F · Seats 9–10")).toBeInTheDocument();
  });

  it("disables booking and the camera when no adjacent seats are available", () => {
    const occupied = Array.from({ length: 8 }, () =>
      Array.from({ length: 12 }, () => true),
    );
    render(<SeatSightline occupied={occupied} title="Afterlight" />);
    expect(screen.getByText("No available pair")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /book seats/i })).toBeDisabled();
  });
});
