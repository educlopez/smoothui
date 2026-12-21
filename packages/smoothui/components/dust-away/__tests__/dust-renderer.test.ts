import { afterEach, expect, it, vi } from "vitest";
import { releaseDust } from "../dust";

function fixture() {
  const image = new Image();
  Object.defineProperties(image, {
    clientHeight: { value: 8 },
    clientWidth: { value: 8 },
    naturalHeight: { value: 8 },
    naturalWidth: { value: 16 },
  });
  const canvas = document.createElement("canvas");
  const context = {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    clip: vi.fn(),
    closePath: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: "",
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(
        Array.from({ length: 64 }).flatMap(() => [12, 118, 230, 255]),
      ),
    })),
    globalAlpha: 1,
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    restore: vi.fn(),
    roundRect: vi.fn(),
    save: vi.fn(),
    setTransform: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  const frames: FrameRequestCallback[] = [];
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) =>
    frames.push(draw),
  );
  const cancel = vi.fn();
  vi.stubGlobal("cancelAnimationFrame", cancel);
  return { cancel, canvas, context, frames, image };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("crops the source to cover, paints grains in its own colors, and completes once", () => {
  const { canvas, context, frames, image } = fixture();
  const complete = vi.fn();
  releaseDust(canvas, image, complete);

  expect(context.drawImage).toHaveBeenNthCalledWith(1, image, -4, 0, 16, 8);
  expect(context.roundRect).toHaveBeenCalledWith(2, 2, 8, 8, 0);

  frames[0]?.(370);
  expect(context.fillRect).toHaveBeenCalled();
  expect(context.fillStyle).toBe("rgb(12 118 230)");
  expect(context.globalAlpha).toBe(1);
  expect(complete).not.toHaveBeenCalled();

  frames[1]?.(1800);
  expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 12, 12);
  expect(complete).toHaveBeenCalledOnce();
  expect(frames).toHaveLength(2);
});

it("gives the owner an escape hatch for unreadable images", () => {
  const { canvas, context, frames, image } = fixture();
  context.getImageData.mockImplementation(() => {
    throw new DOMException("Canvas pixels are unavailable", "SecurityError");
  });
  const complete = vi.fn();
  expect(releaseDust(canvas, image, complete)).toBeUndefined();
  expect(frames).toHaveLength(0);
  expect(complete).not.toHaveBeenCalled();
});

it("cancels the queued frame and removes the pixels without completing", () => {
  const { cancel, canvas, context, image } = fixture();
  const complete = vi.fn();
  const stop = releaseDust(canvas, image, complete);

  expect(stop).toBeTypeOf("function");
  stop?.();
  expect(cancel).toHaveBeenCalledExactlyOnceWith(1);
  expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 12, 12);
  expect(complete).not.toHaveBeenCalled();
});
