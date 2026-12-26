import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TrackingStub from "..";
import { CORNER, peel } from "../peel";
import { releaseVelocity, sheetRelease } from "../release";

const preference = vi.hoisted(() => ({ reduced: false }));

vi.mock("motion/react", () => ({
  useReducedMotion: () => preference.reduced,
}));

afterEach(() => {
  preference.reduced = false;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount() {
  let now = 0;
  let nextId = 0;
  const queue = new Map<number, FrameRequestCallback>();
  const onDetach = vi.fn();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    queue.set(++nextId, fn);
    return nextId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));
  vi.stubGlobal(
    "DOMPoint",
    class {
      x: number;
      y: number;
      constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
      }
      matrixTransform() {
        return this;
      }
    },
  );

  const mounted = render(
    <TrackingStub
      brand="North Studio"
      destination={["NORTH STUDIO", "12 WAREHOUSE ROAD", "MADRID, ES"]}
      message="Made it to the studio."
      onDetach={onDetach}
    />,
  );
  const target = screen.getByRole("button", {
    name: "Peel off the tracking stub",
  });
  const scene = mounted.container.querySelector("[data-stub]");
  const svg = mounted.container.querySelector("svg");
  Object.assign(svg ?? {}, { getScreenCTM: () => ({ inverse: vi.fn() }) });
  Object.assign(target, {
    hasPointerCapture: () => true,
    releasePointerCapture: vi.fn(),
    setPointerCapture: vi.fn(),
  });
  function point(name: string, dx: number, dy: number, button = 0) {
    const event = new Event(name, { bubbles: true });
    Object.assign(event, {
      button,
      clientX: CORNER.x + dx,
      clientY: CORNER.y + dy,
      pointerId: 1,
    });
    fireEvent(target, event);
  }
  function advance(frames: number) {
    act(() => {
      for (let i = 0; i < frames; i++) {
        now += 16;
        const batch = [...queue.values()];
        queue.clear();
        for (const fn of batch) {
          fn(now);
        }
      }
    });
  }
  return { advance, mounted, onDetach, point, queue, scene, target };
}

describe("Tracking Stub", () => {
  it("cancels a small pull and flies only after completing a larger peel", () => {
    const { advance, onDetach, point, scene } = mount();
    point("pointerdown", 0, 0, 2);
    expect(scene?.getAttribute("data-stub")).toBe("rest");
    point("pointerdown", 0, 0);
    point("pointermove", -46, -44);
    expect(scene?.querySelector("[data-stub-flap]")).not.toBeNull();
    point("pointercancel", -46, -44);
    advance(22);
    expect(scene?.querySelector("[data-stub-flap]")).toBeNull();
    expect(onDetach).not.toHaveBeenCalled();

    point("pointerdown", 0, 0);
    point("pointermove", -126, -135);
    point("pointerup", -126, -135);
    advance(1);
    expect(scene?.getAttribute("data-stub")).not.toBe("detached");
    advance(17);
    expect(scene?.getAttribute("data-stub")).toBe("detached");
    advance(30);
    expect(scene?.getAttribute("data-stub")).toBe("removed");
    expect(onDetach).toHaveBeenCalledOnce();
    expect(screen.getByRole("status").textContent).toBe(
      "Made it to the studio.",
    );
  });

  it("restores even a fully peeled stub when the system cancels the gesture", () => {
    const { advance, onDetach, point, scene } = mount();
    point("pointerdown", 0, 0);
    point("pointermove", 0, -184);
    expect(scene?.getAttribute("data-stub")).toBe("detached");
    point("pointercancel", 0, -184);
    advance(22);
    expect(scene?.getAttribute("data-stub")).toBe("rest");
    expect(onDetach).not.toHaveBeenCalled();
  });

  it("falls after a pause when removed from the box while held", () => {
    const { advance, point, scene } = mount();
    point("pointerdown", 0, 0);
    point("pointermove", 0, -184);
    expect(scene?.getAttribute("data-stub")).toBe("detached");
    const path = () =>
      scene?.querySelector("[data-stub-flap] path")?.getAttribute("d");
    const held = path();
    advance(8);
    point("pointerup", 0, -184);
    advance(7);
    expect(path()).not.toBe(held);
    advance(15);
    expect(scene?.getAttribute("data-stub")).toBe("removed");
  });

  it("exposes the printed message without motion when activated by keyboard", () => {
    preference.reduced = true;
    const { mounted, onDetach, queue, target } = mount();
    expect(mounted.container.textContent).toContain("12 WAREHOUSE ROAD");
    fireEvent.click(target, { detail: 0 });
    expect(screen.queryByRole("button")).toBeNull();
    expect(queue.size).toBe(0);
    expect(onDetach).toHaveBeenCalledOnce();
  });

  it("cleans up an interrupted keyboard animation", () => {
    const { advance, mounted, onDetach, queue, target } = mount();
    fireEvent.click(target, { detail: 0 });
    advance(6);
    expect(queue.size).toBe(1);
    mounted.unmount();
    expect(queue.size).toBe(0);
    expect(onDetach).not.toHaveBeenCalled();
  });

  it("preserves the crease phase and caps release speed from recent samples", () => {
    expect(peel({ x: 0, y: 0 }).progress).toBe(0);
    expect(peel({ x: 10, y: 10 }).progress).toBe(1);
    const velocity = releaseVelocity(
      [
        { point: { x: 0, y: 0 }, time: 0 },
        { point: { x: -40, y: -30 }, time: 20 },
      ],
      30,
    );
    expect(Math.hypot(velocity.x, velocity.y)).toBeCloseTo(0.75);
    expect(releaseVelocity([], 100)).toEqual({ x: 0, y: 0 });
    const tear = sheetRelease({ x: -126, y: -135 }, velocity);
    expect(tear.frame(0).loose).toBeUndefined();
    expect(tear.frame(0.75).loose?.paper.length).toBeGreaterThan(0);
    expect(tear.frame(1).opacity).toBe(0);
  });
});
