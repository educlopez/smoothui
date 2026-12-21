import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DotCurrent from "../index";

function setup() {
  vi.useFakeTimers();
  const ctx = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    setTransform: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(
    120,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(
    100,
  );
  let visibility: (visible: boolean) => void = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        visibility = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {
        visibility(true);
      }
      disconnect = vi.fn();
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private readonly resize: () => void;
      constructor(resize: () => void) {
        this.resize = resize;
      }
      observe() {
        this.resize();
      }
      disconnect = vi.fn();
    },
  );
  return { ctx, visibility: (visible: boolean) => visibility(visible) };
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const advance = (ms = 16) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

it("animates a centered keyboard ripple and rests after its lifetime", () => {
  const { ctx } = setup();
  render(<DotCurrent ambient={false} />);
  advance();
  expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 120, 100);
  ctx.arc.mockClear();
  fireEvent.click(screen.getByRole("button"));
  advance();
  expect(ctx.arc.mock.calls.some(([x]) => x % 20 !== 0)).toBe(true);
  advance(950);
  ctx.clearRect.mockClear();
  advance();
  expect(ctx.clearRect).not.toHaveBeenCalled();
});

it("leaves nested controls alone and observes pointer movement on the host", () => {
  const { ctx } = setup();
  const host = document.createElement("section");
  const view = render(
    <DotCurrent ambient={false} interactionRef={{ current: host }}>
      <button type="button">Action</button>
    </DotCurrent>,
    { container: host },
  );
  advance();
  ctx.clearRect.mockClear();
  fireEvent.click(view.container.querySelector("button") as HTMLButtonElement, {
    detail: 1,
  });
  advance();
  expect(ctx.clearRect).not.toHaveBeenCalled();
  fireEvent.pointerMove(host, {
    clientX: 35,
    clientY: 20,
    pointerType: "mouse",
  });
  advance();
  expect(ctx.clearRect).toHaveBeenCalledOnce();
  fireEvent.pointerLeave(host);
  for (let i = 0; i < 8; i++) {
    fireEvent.click(host, { clientX: 20, clientY: 30, detail: 1 });
  }
  advance(64);
  expect(ctx.clearRect).toHaveBeenCalledTimes(5);
  view.unmount();
  ctx.clearRect.mockClear();
  fireEvent.click(host, { detail: 1 });
  advance();
  expect(ctx.clearRect).not.toHaveBeenCalled();
});

it("pauses ambient drift outside the viewport and restarts on reentry", () => {
  const { ctx, visibility } = setup();
  render(<DotCurrent interactive={false} />);
  expect(screen.queryByRole("button")).toBeNull();
  advance(32);
  expect(ctx.clearRect).toHaveBeenCalledTimes(2);
  visibility(false);
  advance(64);
  expect(ctx.clearRect).toHaveBeenCalledTimes(2);
  visibility(true);
  advance();
  expect(ctx.clearRect).toHaveBeenCalledTimes(3);
});
