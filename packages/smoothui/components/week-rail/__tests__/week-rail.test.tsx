import "@testing-library/jest-dom/vitest";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WeekRail, { type WeekRailDay } from "..";

const weeks = [
  ["2026-10-26", "2026-11-01"],
  ["2026-11-02", "2026-11-03"],
  ["2026-11-09", "2026-11-10"],
].map((days) =>
  days.map((date, index): WeekRailDay => ({ date, progress: index - 0.1 })),
);

const strip = () => screen.getByRole("region", { name: /use left and right/i });
const pointer = (clientX: number) => ({
  button: 0,
  clientX,
  isPrimary: true,
  pointerId: 7,
});

describe("WeekRail", () => {
  it("announces the first day of a week, including a week spanning two months", () => {
    const onWeekChange = vi.fn();
    render(
      <WeekRail label="Activity" onWeekChange={onWeekChange} weeks={weeks} />,
    );
    expect(screen.getByText("October 2026")).toBeInTheDocument();
    expect(within(strip()).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByLabelText("Monday 26 October, 0%")).toBeInTheDocument();
    fireEvent.keyDown(strip(), { key: "ArrowLeft" });
    expect(onWeekChange).not.toHaveBeenCalled();
    fireEvent.keyDown(strip(), { key: "ArrowRight" });
    expect(onWeekChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByText("November 2026")).toBeInTheDocument();
    fireEvent.keyDown(strip(), { key: "ArrowRight" });
    expect(onWeekChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(strip(), { key: "ArrowRight" });
    expect(onWeekChange).toHaveBeenCalledTimes(2);
  });

  it("tracks only the primary pointer and commits a week on release, not cancellation", () => {
    const onWeekChange = vi.fn();
    render(<WeekRail onWeekChange={onWeekChange} weeks={weeks} />);
    const rail = strip();
    Object.defineProperty(rail, "clientWidth", { value: 300 });
    Object.defineProperty(rail, "setPointerCapture", { value: vi.fn() });
    fireEvent.pointerDown(rail, { ...pointer(240), isPrimary: false });
    fireEvent.pointerMove(rail, pointer(90));
    fireEvent.pointerUp(rail, pointer(90));
    expect(onWeekChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(rail, pointer(240));
    fireEvent.pointerMove(rail, pointer(90));
    expect(screen.getByText("October 2026")).toBeInTheDocument();
    fireEvent.pointerCancel(rail, pointer(90));
    expect(onWeekChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(rail, pointer(240));
    fireEvent.pointerMove(rail, pointer(90));
    fireEvent.pointerUp(rail, pointer(90));
    expect(onWeekChange).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("clamps the default index and renders nothing with no calendar data", () => {
    const { rerender } = render(<WeekRail defaultIndex={20} weeks={weeks} />);
    expect(strip()).toHaveAttribute("data-week", "2");
    rerender(<WeekRail weeks={[]} />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
