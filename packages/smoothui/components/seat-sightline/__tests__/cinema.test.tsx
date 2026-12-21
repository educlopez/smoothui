import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { InstancedMesh, type PerspectiveCamera, type Scene } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cameraPose,
  createArtwork,
  floorY,
  paintAuditorium,
} from "../auditorium";
import { Cinema } from "../cinema";
import { mountAuditorium } from "../cinema-3d";

const gpu = vi.hoisted(() => ({
  dispose: vi.fn(),
  forceContextLoss: vi.fn(),
  render: vi.fn(),
  setPixelRatio: vi.fn(),
  setSize: vi.fn(),
}));

vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  WebGLRenderer: class {
    capabilities = { getMaxAnisotropy: () => 8 };
    dispose = gpu.dispose;
    forceContextLoss = gpu.forceContextLoss;
    render = gpu.render;
    setPixelRatio = gpu.setPixelRatio;
    setSize = gpu.setSize;
  },
}));

const colors = { amber: "gold", green: "green", ink: "white", pink: "pink" };
const pair = { column: 8, row: 6 };
const gradient = { addColorStop: vi.fn() };
const drawing = {
  beginPath: vi.fn(),
  clearRect: vi.fn(),
  closePath: vi.fn(),
  createImageData: (w: number, h: number) => ({
    data: new Uint8ClampedArray(w * h * 4),
  }),
  createLinearGradient: () => gradient,
  createRadialGradient: () => gradient,
  drawImage: vi.fn(),
  ellipse: vi.fn(),
  fill: vi.fn(),
  fillRect: vi.fn(),
  fillText: vi.fn(),
  getImageData: () => ({ data: [158, 132, 117, 255] }),
  lineTo: vi.fn(),
  putImageData: vi.fn(),
  restore: vi.fn(),
  save: vi.fn(),
  setTransform: vi.fn(),
  stroke: vi.fn(),
  transform: vi.fn(),
};

const fakeContexts = (webgl: boolean) => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    kind: string,
  ) => {
    if (kind === "2d") {
      return drawing;
    }
    return kind === "webgl2" && webgl ? {} : null;
  }) as HTMLCanvasElement["getContext"]);
};

const signal = () => {
  const handlers = new Set<() => void>();
  let current = 0;
  return {
    get: () => current,
    listeners: handlers,
    on: (_event: "change", draw: () => void) => {
      handlers.add(draw);
      return () => handlers.delete(draw);
    },
    set: (value: number) => {
      current = value;
      for (const draw of handlers) {
        draw();
      }
    },
  };
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("auditorium rendering", () => {
  it("draws the film artwork and clips the projected fallback at close and oblique angles", () => {
    fakeContexts(false);
    const canvas = createArtwork("Afterlight", colors);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Missing test context");
    }
    expect(drawing.fillText).toHaveBeenCalledWith("Afterlight", 400, 196, 690);
    paintAuditorium(context, 540, 450, 0, 0, pair, colors, canvas);
    expect(drawing.drawImage).not.toHaveBeenCalled();
    for (const [t, angle] of [
      [0.35, 0],
      [1, 0.9],
      [1, -0.9],
    ]) {
      paintAuditorium(context, 540, 450, t, angle, pair, colors, canvas);
    }
    expect(drawing.drawImage).toHaveBeenCalled();
    expect(
      drawing.lineTo.mock.calls.every((args) => args.every(Number.isFinite)),
    ).toBe(true);
    expect(mountAuditorium(canvas, canvas, colors)).toBeNull();
  });

  it("builds the rows as instanced geometry and moves the actual camera to the selected pair", () => {
    fakeContexts(true);
    const canvas = document.createElement("canvas");
    const renderer = mountAuditorium(
      canvas,
      createArtwork("Afterlight", colors),
      colors,
    );
    if (!renderer) {
      throw new Error("Missing mock WebGL renderer");
    }
    renderer.render(640, 500, 1, 0.15, 0, pair);
    const [scene, lens] = gpu.render.mock.lastCall as [
      Scene,
      PerspectiveCamera,
    ];
    const above = lens.position.y;
    expect(
      scene.children.some(
        (node) => node instanceof InstancedMesh && node.count === 96,
      ),
    ).toBe(true);
    renderer.render(640, 500, 1, 1, 0, pair);
    expect(lens.position.y).toBeLessThan(above);
    expect(lens.position.y).toBeCloseTo(floorY(pair.row) + 1.65);
    const forward = lens.quaternion.clone();
    renderer.render(640, 500, 1, 1, 0.5, pair);
    expect(lens.position.toArray()).toEqual([
      ...cameraPose(640, 500, 1, 0.5, pair).origin,
    ]);
    expect(lens.quaternion.equals(forward)).toBe(false);
    expect(gpu.setSize).toHaveBeenCalledTimes(1);
    renderer.render(360, 500, 1.5, 1, 0.5, pair);
    expect(gpu.setSize).toHaveBeenLastCalledWith(360, 500, false);
    renderer.dispose();
    expect(gpu.dispose).toHaveBeenCalledOnce();
    expect(gpu.forceContextLoss).toHaveBeenCalledOnce();
  });

  it("keeps the Canvas fallback interactive if the GPU is lost and removes every listener on unmount", async () => {
    fakeContexts(true);
    const camera = signal();
    const look = signal();
    const { container, unmount } = render(
      <Cinema
        camera={camera}
        look={look}
        selection={pair}
        title="Afterlight"
      />,
    );
    const host = container.firstElementChild;
    if (!host) {
      throw new Error("Missing cinema host");
    }
    Object.defineProperties(host, {
      clientHeight: { value: 380 },
      clientWidth: { value: 500 },
    });
    expect(
      host.querySelector('[data-cinema-renderer="canvas2d"]'),
    ).not.toBeNull();
    expect(gpu.render).not.toHaveBeenCalled();
    act(() => camera.set(1));
    await waitFor(() => {
      expect(
        host.querySelector('[data-cinema-renderer="webgl"]'),
      ).not.toBeNull();
    });
    const canvas = host.querySelector("canvas");
    if (!canvas) {
      throw new Error("Missing WebGL canvas");
    }
    fireEvent(canvas, new Event("webglcontextlost"));
    expect(
      host.querySelector('[data-cinema-renderer="canvas2d"]'),
    ).not.toBeNull();
    const before = drawing.drawImage.mock.calls.length;
    act(() => look.set(0.75));
    await waitFor(() =>
      expect(drawing.drawImage.mock.calls.length).toBeGreaterThan(before),
    );
    unmount();
    expect(camera.listeners.size).toBe(0);
    expect(look.listeners.size).toBe(0);
    expect(gpu.dispose).toHaveBeenCalledOnce();
  });
});
