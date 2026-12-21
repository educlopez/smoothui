import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ParcelStack from "..";
import { DEFAULT_ROWS, normalizeRows, type ParcelRows } from "../parcel-config";

const mocks = vi.hoisted(() => ({
  destroy: vi.fn(),
  lost: undefined as (() => void) | undefined,
  mount: vi.fn(),
  nudge: vi.fn(),
  reduced: false,
  reset: vi.fn(),
}));

vi.mock("motion/react", () => ({
  useReducedMotion: () => mocks.reduced,
}));

vi.mock("../parcel-scene", () => ({
  loadParcels: async () => Promise.resolve(),
  mountParcels: (
    root: HTMLDivElement,
    canvas: HTMLCanvasElement,
    options: unknown,
    unavailable: () => void,
  ) => {
    mocks.mount(root, canvas, options);
    mocks.lost = unavailable;
    return {
      destroy: mocks.destroy,
      nudge: mocks.nudge,
      reset: mocks.reset,
    };
  },
}));

describe("Parcel Stack", () => {
  it("keeps the approved default layout and bounds custom rows by their support", () => {
    expect(DEFAULT_ROWS.map((row) => row.length)).toEqual([4, 3, 2, 1]);
    const overcrowded = Array.from({ length: 10 }, () => ({}));
    const rows = normalizeRows([[], overcrowded, [{}], [], overcrowded]);
    expect(rows.map((row) => row.length)).toEqual([6, 1, 1]);
    expect(normalizeRows(Array.from({ length: 10 }, () => [{}]))).toHaveLength(
      6,
    );
  });

  it("renders a configured still without initializing physics for reduced motion", () => {
    mocks.reduced = true;
    mocks.mount.mockClear();
    const rows: ParcelRows = [
      [{ code: "CPH", front: "label", sticker: { text: "FRAGILE" } }],
    ];
    render(<ParcelStack label="Incoming parcels" mark={false} rows={rows} />);
    expect(screen.getByRole("img", { name: "Incoming parcels" }).tagName).toBe(
      "svg",
    );
    expect(screen.getByText("CPH").textContent).toBe("CPH");
    expect(screen.getByText("FRAGILE").textContent).toBe("FRAGILE");
    expect(screen.queryByRole("button")).toBeNull();
    expect(mocks.mount).not.toHaveBeenCalled();
    mocks.reduced = false;
  });

  it("exposes both live actions and returns to the still if WebGL is lost", async () => {
    const { container } = render(<ParcelStack aria-describedby="hint" />);
    const nudge = await screen.findByRole("button", { name: "Nudge parcel" });
    fireEvent.click(nudge);
    fireEvent.click(screen.getByRole("button", { name: "Rebuild stack" }));
    expect(mocks.nudge).toHaveBeenCalledOnce();
    expect(mocks.reset).toHaveBeenCalledOnce();
    expect(container.firstElementChild?.getAttribute("aria-describedby")).toBe(
      "hint",
    );
    mocks.lost?.();
    await waitFor(() => expect(nudge.isConnected).toBe(false));
    expect(mocks.destroy).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("img", { name: "Stack of cardboard parcels" }).tagName,
    ).toBe("svg");
  });
});
