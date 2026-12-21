import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import BokehFlight from "../components/bokeh-flight";
import ClothDrape from "../components/cloth-drape";
import DriftPool from "../components/drift-pool";
import ParticleAtlas from "../components/particle-atlas";
import SpinBloom from "../components/spin-bloom";

const capture = vi.fn();
const clear = vi.fn();
const arc = vi.fn();
const draw = vi.fn();
const transform = vi.fn();
const translate = vi.fn();
const disconnect = vi.fn();

function frame() {
  act(() => vi.advanceTimersByTime(36));
}

function drag(el: Element, x = 320, y = 180) {
  Object.assign(el, {
    hasPointerCapture: () => true,
    setPointerCapture: capture,
  });
  const init = { button: 0, isPrimary: true, pointerId: 1 };
  fireEvent.pointerDown(el, { ...init, clientX: x, clientY: y });
  fireEvent.pointerMove(el, {
    ...init,
    buttons: 1,
    clientX: x - 96,
    clientY: y + 80,
  });
  frame();
  fireEvent.lostPointerCapture(el, init);
  fireEvent.pointerLeave(el, init);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private readonly callback: () => void;
      constructor(callback: () => void) {
        this.callback = callback;
      }
      observe() {
        this.callback();
      }
      disconnect = disconnect;
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private readonly callback: (
        entries: { isIntersecting: boolean }[],
      ) => void;
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        this.callback = callback;
      }
      observe() {
        this.callback([{ isIntersecting: true }]);
      }
      disconnect = disconnect;
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(480);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(360);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 480, 360),
  );
  const noop = () => undefined;
  const ctx = {
    arc,
    beginPath: noop,
    clearRect: clear,
    clip: noop,
    closePath: noop,
    drawImage: draw,
    ellipse: noop,
    fill: noop,
    fillRect: noop,
    fillText: noop,
    getImageData: () => ({ data: new Uint8ClampedArray(760 * 800 * 4) }),
    lineTo: noop,
    moveTo: noop,
    putImageData: noop,
    quadraticCurveTo: noop,
    resetTransform: noop,
    restore: noop,
    rotate: noop,
    roundRect: noop,
    save: noop,
    scale: noop,
    setTransform: transform,
    stroke: noop,
    translate,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("resizes, grabs, shakes and pauses the rigid bodies without a background loop", () => {
  const { container, rerender, unmount } = render(<DriftPool count={25} />);
  const canvas = container.querySelector("canvas");
  if (!canvas) {
    throw new Error("Missing pool");
  }
  expect(canvas.width).toBe(480 * devicePixelRatio);
  frame();
  const [x, y] = translate.mock.calls.at(-1) ?? [];
  expect(x).toBeGreaterThan(0);
  drag(canvas, x, y);
  expect(capture).toHaveBeenCalled();
  rerender(<DriftPool count={28} shake={2} />);
  frame();
  expect(translate.mock.calls.at(-1)).not.toEqual([x, y]);
  rerender(<DriftPool count={5} paused />);
  clear.mockClear();
  frame();
  expect(clear).not.toHaveBeenCalled();
  unmount();
  expect(disconnect).toHaveBeenCalledTimes(2);
});

it("warps a printed texture under pointer pressure and cancels the cloth simulation on removal", () => {
  const { unmount } = render(<ClothDrape print="Field" />);
  const button = screen.getByRole("button", { name: /Field/ });
  drag(button, 230, 260);
  fireEvent.click(button, { detail: 0 });
  frame();
  expect(draw).toHaveBeenCalled();
  expect(transform.mock.calls.some(([, skew]) => Math.abs(skew) > 0.01)).toBe(
    true,
  );
  expect(transform.mock.calls.flat().every(Number.isFinite)).toBe(true);
  unmount();
  draw.mockClear();
  frame();
  expect(draw).not.toHaveBeenCalled();
});

it("separates drag, burst and click, and cycles the three point clouds", () => {
  const { unmount } = render(<ParticleAtlas density={300} />);
  const button = screen.getByRole("button", { name: /Butterfly/ });
  drag(button);
  fireEvent.click(button, { detail: 1 });
  act(() => vi.advanceTimersByTime(230));
  expect(button).toHaveAccessibleName(/Butterfly/);
  fireEvent.doubleClick(button);
  fireEvent.keyDown(button, { key: "ArrowRight" });
  fireEvent.keyDown(button, { key: "s" });
  for (const name of ["Bolt", "Globe", "Butterfly"]) {
    fireEvent.click(button, { detail: 0 });
    frame();
    expect(button).toHaveAccessibleName(`Change shape: ${name}`);
  }
  expect(arc.mock.calls.length).toBeGreaterThan(100);
  expect(arc.mock.calls.flat().every(Number.isFinite)).toBe(true);
  unmount();
  arc.mockClear();
  frame();
  expect(arc).not.toHaveBeenCalled();
});

it("renders a bounded rotation while dragging and coasts on release", () => {
  const { container } = render(<SpinBloom />);
  const button = screen.getByRole("button", { name: "Spin flower" });
  drag(button);
  const rotor = container.querySelector('g[transform^="rotate("]');
  expect(rotor).not.toBeNull();
  const first = rotor?.getAttribute("transform");
  frame();
  expect(rotor?.getAttribute("transform")).not.toBe(first);
  fireEvent.click(button, { detail: 0 });
  frame();
  expect(container.innerHTML).not.toContain("NaN");
});

it("moves depth layers only while playback is enabled", () => {
  const images = ["/a.webp", "/b.webp"];
  const { container, rerender, unmount } = render(
    <BokehFlight images={images} />,
  );
  const img = container.querySelector<HTMLElement>("[data-flight]");
  if (!img) {
    throw new Error("Missing bokeh layer");
  }
  const initial = img.style.transform;
  fireEvent.pointerMove(img, { clientX: 130, clientY: 75 });
  frame();
  expect(img.style.transform).not.toBe(initial);
  fireEvent.pointerLeave(img);
  rerender(
    <BokehFlight images={images} paused interactive={false} focus={0.4} />,
  );
  const paused = img.style.transform;
  frame();
  expect(img.style.transform).toBe(paused);
  unmount();
  expect(disconnect).toHaveBeenCalledTimes(2);
});
