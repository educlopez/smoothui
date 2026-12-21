import { type Camera, Mesh, type Scene, Vector3 } from "three";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { DEFAULT_CARTON, DEFAULT_ROWS, SMOOTHUI_MARK } from "../parcel-config";
import { loadParcels, mountParcels } from "../parcel-scene";

const gpu = vi.hoisted(() => ({ frame: vi.fn(), release: vi.fn() }));

vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>();
  class Renderer {
    dispose = gpu.release;
    shadowMap = {};
    setClearColor = vi.fn();
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    render(scene: Scene, camera: Camera) {
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      gpu.frame(scene, camera);
    }
  }
  return { ...actual, WebGLRenderer: Renderer };
});

beforeAll(loadParcels);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function makeScene(mark: typeof SMOOTHUI_MARK | false = SMOOTHUI_MARK) {
  vi.useFakeTimers({ toFake: ["clearTimeout", "setTimeout"] });
  // JSDOM cannot draw paths; the Three.js meshes and Rapier colliders stay real.
  vi.stubGlobal("Path2D", class {});
  let elapsed = 0;
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const draw = {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    createImageData: (w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
    }),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    putImageData: vi.fn(),
    restore: vi.fn(),
    roundRect: vi.fn(),
    save: vi.fn(),
    scale: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    draw as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: true,
  } as MediaQueryList);
  vi.spyOn(performance, "now").mockImplementation(() => elapsed);
  vi.spyOn(Math, "random").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    frames.set(++next, fn);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  let intersection: IntersectionObserverCallback | undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      disconnect = vi.fn();
      observe = vi.fn();
      constructor(callback: IntersectionObserverCallback) {
        intersection = callback;
      }
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );

  const root = document.createElement("div");
  const canvas = document.createElement("canvas");
  const capture = vi.fn();
  canvas.setPointerCapture = capture;
  const unavailable = vi.fn();
  const bounds = new DOMRect(0, 0, 820, 650);
  vi.spyOn(root, "getBoundingClientRect").mockReturnValue(bounds);
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(bounds);
  const rows = [
    [
      { sticker: { text: "FRAGILE" } },
      { code: "CPH", front: "label" as const, label: "STUDIO NORTH" },
      { front: "plain" as const, sticker: "none" as const },
      { code: "MAD" },
    ],
    ...DEFAULT_ROWS.slice(1),
  ];
  const runtime = mountParcels(
    root,
    canvas,
    { cartonColor: DEFAULT_CARTON, mark, rows },
    unavailable,
  );

  function advance(count: number) {
    for (let i = 0; i < count; i++) {
      elapsed += 16;
      vi.advanceTimersByTime(16);
      const pending = Array.from(frames.values());
      frames.clear();
      for (const fn of pending) {
        fn(elapsed);
      }
    }
  }

  function pointer(name: string, x: number, y: number, type = "mouse") {
    const event = new Event(name);
    Object.assign(event, {
      buttons: type === "touch" ? 1 : 0,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType: type,
    });
    Object.defineProperty(event, "timeStamp", { value: elapsed });
    canvas.dispatchEvent(event);
  }

  function view() {
    const [scene, camera] = gpu.frame.mock.lastCall as [Scene, Camera];
    const boxes = scene.children.filter(
      (child) => child instanceof Mesh && Array.isArray(child.material),
    );
    const top = boxes.at(-1);
    if (!top) {
      throw new Error("Missing simulated parcel");
    }
    const p = top.localToWorld(new Vector3(0, 0, 0.51)).project(camera);
    return {
      point: {
        x: (p.x + 1) * 0.5 * bounds.width,
        y: (1 - p.y) * 0.5 * bounds.height,
      },
      top,
      visible: boxes.filter((box) => box.visible),
    };
  }

  function setVisible(visible: boolean) {
    intersection?.(
      [{ isIntersecting: visible } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  }

  return {
    advance,
    canvas,
    capture,
    draw,
    frames,
    pointer,
    runtime,
    setVisible,
    unavailable,
    view,
  };
}

it("runs the real contact simulation on mouse and touch, then rebuilds", () => {
  const { advance, capture, draw, pointer, runtime, view } = makeScene();
  try {
    runtime.nudge();
    advance(125);
    expect(view().visible).toHaveLength(10);
    expect(draw.fillText).toHaveBeenCalledWith("FRAGILE", 62, 28, 102);
    expect(draw.fillText).toHaveBeenCalledWith("STUDIO NORTH", 256, 95, 85);

    const { point, top } = view();
    const before = top.position.clone();
    const previousPaints = draw.translate.mock.calls.length;
    pointer("pointermove", point.x + 20, point.y);
    advance(4);
    expect(draw.translate.mock.calls.length).toBeGreaterThan(previousPaints);
    pointer("pointermove", point.x - 26, point.y);
    advance(14);
    pointer("pointerleave", 1, 1);
    expect(top.position.distanceTo(before)).toBeGreaterThan(0.1);

    runtime.reset();
    advance(95);
    const rebuilt = view();
    expect(rebuilt.visible).toHaveLength(10);
    expect(rebuilt.top.position.distanceTo(before)).toBeLessThan(0.1);

    pointer("pointerdown", 1, 1, "touch");
    expect(capture).not.toHaveBeenCalled();
    pointer("pointerdown", rebuilt.point.x, rebuilt.point.y, "touch");
    expect(capture).toHaveBeenCalledWith(1);
    advance(2);
    pointer("pointermove", rebuilt.point.x + 20, rebuilt.point.y + 16, "touch");
    pointer("pointercancel", rebuilt.point.x, rebuilt.point.y, "touch");
    pointer("pointermove", rebuilt.point.x - 28, rebuilt.point.y, "touch");
    advance(10);
    expect(rebuilt.top.position.distanceTo(before)).toBeGreaterThan(0.1);
  } finally {
    runtime.destroy();
  }
});

it("blinks only while visible, releases resources and reports WebGL loss", () => {
  const { advance, canvas, draw, frames, runtime, setVisible, unavailable } =
    makeScene();
  try {
    advance(150);
    setVisible(false);
    expect(frames.size).toBe(0);
    draw.scale.mockClear();
    advance(250);
    expect(draw.scale).not.toHaveBeenCalled();

    setVisible(true);
    advance(225);
    expect(draw.scale.mock.calls.some(([x, y]) => x === 1 && y < 0.5)).toBe(
      true,
    );
    runtime.nudge();
    advance(12);
    expect(draw.scale.mock.calls.some(([x, y]) => x < 0.95 && y > 1.2)).toBe(
      true,
    );

    const lost = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(unavailable).toHaveBeenCalledOnce();
  } finally {
    runtime.destroy();
  }
  expect(frames.size).toBe(0);
  expect(gpu.release).toHaveBeenCalledOnce();
  advance(225);
  expect(frames.size).toBe(0);
});

it("does not paint or schedule an animated mark when it is disabled", () => {
  const { advance, draw, runtime, view } = makeScene(false);
  try {
    advance(225);
    expect(view().visible).toHaveLength(10);
    expect(draw.scale).not.toHaveBeenCalled();
  } finally {
    runtime.destroy();
  }
});
