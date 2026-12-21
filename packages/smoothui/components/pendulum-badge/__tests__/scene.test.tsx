import { cleanup, render, screen } from "@testing-library/react";
import type { Camera } from "three";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import PendulumBadge from "..";
import { loadPhysics } from "../rig";
import { mountBadge } from "../scene";

const gpu = vi.hoisted(() => ({ frame: vi.fn(), release: vi.fn() }));

vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>();
  class Renderer {
    dispose = gpu.release;
    render(_: unknown, camera: Camera) {
      camera.updateMatrixWorld();
      gpu.frame();
    }
    setPixelRatio(_: number) {
      // The DOM geometry in this test is measured in CSS pixels.
    }
    setSize(_w: number, _h: number) {
      // No backing framebuffer is allocated by the test renderer.
    }
  }
  class EnvironmentMap {
    dispose = vi.fn();
    fromScene() {
      return { dispose: vi.fn(), texture: new actual.Texture() };
    }
  }
  return { ...actual, PMREMGenerator: EnvironmentMap, WebGLRenderer: Renderer };
});

vi.mock("three/addons/environments/RoomEnvironment.js", () => ({
  RoomEnvironment: class {
    dispose = vi.fn();
  },
}));

beforeAll(loadPhysics);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("uses the actual joint simulation on pointer capture and releases it on cancellation or WebGL loss", () => {
  const noop = () => undefined;
  const gradient = { addColorStop: noop };
  const ctx = {
    beginPath: noop,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    fillRect: noop,
    fillText: noop,
    getImageData: () => ({ data: new Uint8ClampedArray([60, 60, 60, 255]) }),
    lineTo: noop,
    moveTo: noop,
    rotate: noop,
    stroke: noop,
    strokeRect: noop,
    translate: noop,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  let elapsed = 0;
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    frames.set(++next, cb);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  function advance(n: number) {
    for (let i = 0; i < n; i++) {
      elapsed += 16;
      const pending = [...frames.values()];
      frames.clear();
      for (const fn of pending) {
        fn(elapsed);
      }
    }
  }
  const host = document.createElement("div");
  const canvas = document.createElement("canvas");
  const button = document.createElement("button");
  const lost = vi.fn();
  let pointer: number | undefined;
  Object.defineProperties(host, {
    clientHeight: { value: 680 },
    clientWidth: { value: 810 },
  });
  Object.assign(button, {
    hasPointerCapture: (id: number) => id === pointer,
    releasePointerCapture: () => {
      pointer = undefined;
    },
    setPointerCapture: (id: number) => {
      pointer = id;
    },
  });
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 810, 680),
  );
  const dispose = mountBadge(
    host,
    canvas,
    button,
    {
      detail: "Studio access",
      firstName: "Atlas",
      lastName: "Studio",
      serial: "01",
    },
    lost,
  );
  function point(name: string, x: number, y: number) {
    const event = new Event(name);
    Object.assign(event, {
      button: 0,
      clientX: x,
      clientY: y,
      isPrimary: true,
      pointerId: 1,
    });
    button.dispatchEvent(event);
  }
  try {
    expect(Number(host.dataset.badgeY)).toBeLessThan(0);
    point("pointerdown", 10, 10);
    expect(pointer).toBeUndefined();
    point("pointerdown", 405, 430);
    expect(pointer).toBe(1);
    expect(host).toHaveAttribute("data-dragging");
    point("pointermove", 405, 552);
    advance(35);
    const y = Number(host.dataset.badgeY);
    expect(Number(host.dataset.tension)).toBeGreaterThan(0.3);
    point("pointerup", 405, 552);
    expect(pointer).toBeUndefined();
    expect(host).not.toHaveAttribute("data-dragging");
    advance(21);
    expect(Number(host.dataset.badgeY)).toBeGreaterThan(y + 0.3);
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    button.click();
    advance(20);
    const keyboardEscape = new KeyboardEvent("keydown", { key: "Escape" });
    button.dispatchEvent(keyboardEscape);
    advance(1000);
    canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    expect(lost).toHaveBeenCalledOnce();
    expect(gpu.frame.mock.calls.length).toBeGreaterThan(50);
  } finally {
    dispose();
    expect(gpu.release).toHaveBeenCalled();
    expect(frames.size).toBe(0);
  }
});

it("keeps the name and pass metadata in the static reduced-motion fallback", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    matches: true,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  } as unknown as MediaQueryList);
  render(<PendulumBadge firstName="Atlas" lastName="Studio" />);
  expect(
    screen.getByRole("img", { name: /Atlas Studio, Studio pass/ }),
  ).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
