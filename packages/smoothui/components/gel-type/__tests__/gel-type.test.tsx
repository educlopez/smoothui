import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GelType from "..";
import { createMaterial } from "../material";

vi.mock(import("../glyphs"), async (load) => ({
  ...(await load()),
  samplePath: () => ({ count: 1, segments: Float32Array.of(20, 50, 80, 50) }),
}));
vi.mock(import("../material"), () => ({ createMaterial: vi.fn() }));

let frames: Map<number, FrameRequestCallback>;
let now: number;

function tick(count = 1) {
  act(() => {
    for (let i = 0; i < count; i++) {
      now += 1000 / 60;
      const current = [...frames.values()];
      frames.clear();
      for (const renderFrame of current) {
        renderFrame(now);
      }
    }
  });
}

function pointer(node: HTMLElement, type: string, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.defineProperties(event, {
    movementX: { value: 3 },
    movementY: { value: 2 },
    pointerId: { value: 1 },
    pointerType: { value: "mouse" },
  });
  fireEvent(node, event);
}

beforeEach(() => {
  frames = new Map();
  now = 0;
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (target: number) =>
    frames.delete(target),
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 124, 172),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(createMaterial).mockReset();
});

describe("Gel Type", () => {
  it("uses the brand ramp in its static fallback and omits unsupported text", () => {
    vi.mocked(createMaterial).mockReturnValue(null);
    const { container, rerender } = render(<GelType text=" Á-b  C! " />);
    expect(screen.getByRole("img", { name: "AB C" })).toBeVisible();
    expect(container.querySelector("canvas")).toHaveAttribute("hidden");
    expect(container.querySelector("[data-gel-tint]")).toHaveAttribute(
      "stop-color",
      "var(--color-brand)",
    );
    rerender(<GelType palette={["rebeccapurple"]} text="a" />);
    expect(container.querySelector("[data-gel-tint]")).toHaveAttribute(
      "stop-color",
      "rebeccapurple",
    );
    rerender(<GelType text="!" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("captures only the stroke, deforms during a drag, and returns after Escape", () => {
    let position = 0;
    const draw = vi.fn<NonNullable<ReturnType<typeof createMaterial>>["draw"]>(
      ([layer]) => {
        const [, y] = layer.pose;
        position = y;
        return true;
      },
    );
    vi.mocked(createMaterial).mockReturnValue({ destroy: vi.fn(), draw });
    const { container } = render(<GelType text="L" />);
    const root = container.querySelector<HTMLElement>("[data-gel-type]");
    if (!root) {
      throw new Error("Missing Gel Type root");
    }
    const capture = vi.fn();
    const release = vi.fn();
    Object.assign(root, {
      hasPointerCapture: () => true,
      releasePointerCapture: release,
      setPointerCapture: capture,
    });

    pointer(root, "pointerdown", 10, 10);
    expect(capture).not.toHaveBeenCalled();
    pointer(root, "pointerdown", 25, 50);
    expect(capture).toHaveBeenCalledWith(1);

    pointer(root, "pointermove", 28, 89);
    tick(16);
    expect(position).toBeGreaterThan(67);
    expect(root).toHaveAttribute("data-dragging", "true");
    fireEvent.keyDown(window, { key: "Escape" });
    tick(130);
    expect(release).toHaveBeenCalledWith(1);
    expect(root).not.toHaveAttribute("data-dragging");
    expect(position).toBe(50);

    pointer(root, "pointerdown", 25, 50);
    pointer(root, "pointermove", 25, 84);
    tick(12);
    pointer(root, "pointerup", 25, 84);
    expect(root).not.toHaveAttribute("data-dragging");
    tick(130);
    expect(position).toBe(50);
  });

  it("plays the accessible bounce and survives context loss and restoration", () => {
    let position = 50;
    const destroy = vi.fn();
    const draw = vi.fn<NonNullable<ReturnType<typeof createMaterial>>["draw"]>(
      ([layer]) => {
        const [, y] = layer.pose;
        position = y;
        return true;
      },
    );
    vi.mocked(createMaterial).mockReturnValue({ destroy, draw });
    const { container, unmount } = render(<GelType text="L" />);
    const canvas = container.querySelector("canvas");
    if (!canvas) {
      throw new Error("Missing Gel Type canvas");
    }
    const button = screen.getByRole("button", { hidden: true });
    fireEvent.click(button);
    tick(4);
    expect(position).toBeGreaterThan(50);

    const lost = new Event("webglcontextlost", { cancelable: true });
    fireEvent(canvas, lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(canvas).toHaveAttribute("hidden");
    fireEvent(canvas, new Event("webglcontextrestored"));
    expect(canvas).not.toHaveAttribute("hidden");
    expect(createMaterial).toHaveBeenCalledTimes(2);
    unmount();
    expect(destroy).toHaveBeenCalledOnce();
    expect(frames.size).toBe(0);
  });
});
