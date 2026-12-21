import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  installIntersectionObserverMock,
  uninstallIntersectionObserverMock,
} from "../../../test-utils/canvas-2d";
import EmberWave from "../index";

function renderer() {
  vi.useFakeTimers();
  const visibility = installIntersectionObserverMock();
  const gl = {
    attachShader: vi.fn(),
    blendFunc: vi.fn(),
    compileShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    createShader: vi.fn(() => ({})),
    deleteProgram: vi.fn(),
    deleteShader: vi.fn(),
    disable: vi.fn(),
    drawArrays: vi.fn(),
    drawArraysInstanced: vi.fn(),
    enable: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getUniformLocation: (_: unknown, name: string) => name,
    linkProgram: vi.fn(),
    shaderSource: vi.fn(),
    uniform1f: vi.fn(),
    uniform1i: vi.fn(),
    uniform2f: vi.fn(),
    uniform3fv: vi.fn(),
    useProgram: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    kind: string,
  ) => (kind === "webgl2" ? gl : null)) as HTMLCanvasElement["getContext"]);
  vi.spyOn(
    HTMLCanvasElement.prototype,
    "getBoundingClientRect",
  ).mockReturnValue(new DOMRect(10, 20, 400, 200));
  return { gl, visibility };
}

afterEach(() => {
  cleanup();
  uninstallIntersectionObserverMock();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("keeps foreground content usable without WebGL2 and removes the wave trigger from keyboard navigation", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  render(
    <EmberWave>
      <a href="/docs">Read docs</a>
    </EmberWave>,
  );
  expect(screen.getByRole("link").getAttribute("href")).toBe("/docs");
  expect(screen.queryByRole("button")).toBeNull();
});

it("anchors a press to the beam, caps simultaneous waves and lets them decay", () => {
  const { gl } = renderer();
  render(<EmberWave waveLabel="Ripple" />);
  const button = screen.getByRole("button", { name: "Ripple" });
  fireEvent.pointerMove(button, {
    clientX: 260,
    clientY: 70,
    pointerType: "mouse",
  });
  fireEvent.pointerDown(button, {
    button: 0,
    clientX: 260,
    clientY: 70,
    pointerType: "mouse",
  });
  vi.advanceTimersToNextFrame();
  expect(gl.uniform2f).toHaveBeenCalledWith("cursor", 0.25, 0.25);
  expect(gl.uniform1i).toHaveBeenLastCalledWith("count", 2);
  fireEvent.pointerLeave(button);
  for (let i = 0; i < 10; i++) {
    fireEvent.click(button, { detail: 0 });
  }
  vi.advanceTimersToNextFrame();
  expect(gl.uniform1i).toHaveBeenLastCalledWith("count", 8);
  vi.advanceTimersByTime(5100);
  expect(gl.uniform1i).toHaveBeenLastCalledWith("count", 0);
});

it("pauses and changes density without recreating the GPU programs and stops offscreen", () => {
  const { gl, visibility } = renderer();
  const { rerender, unmount } = render(<EmberWave />);
  vi.advanceTimersToNextFrame();
  rerender(<EmberWave paused density={0.5} />);
  vi.advanceTimersToNextFrame();
  expect(gl.drawArraysInstanced.mock.lastCall?.[3]).toBe(16_000);
  expect(screen.queryByRole("button")).toBeNull();
  gl.drawArrays.mockClear();
  vi.advanceTimersByTime(200);
  expect(gl.drawArrays).not.toHaveBeenCalled();
  rerender(<EmberWave interactive={false} />);
  visibility.trigger(false);
  vi.advanceTimersByTime(200);
  expect(gl.drawArrays).not.toHaveBeenCalled();
  visibility.trigger(true);
  vi.advanceTimersToNextFrame();
  expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  expect(gl.createProgram).toHaveBeenCalledTimes(2);
  unmount();
  expect(gl.deleteProgram).toHaveBeenCalledTimes(2);
});

it("restores both rendering passes after a lost context", () => {
  const { gl } = renderer();
  const { container } = render(<EmberWave />);
  const canvas = container.querySelector("canvas");
  if (!canvas) {
    throw new Error("Missing canvas");
  }
  fireEvent(canvas, new Event("webglcontextlost", { cancelable: true }));
  expect(gl.deleteProgram).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("button")).toBeNull();
  fireEvent(canvas, new Event("webglcontextrestored"));
  vi.advanceTimersToNextFrame();
  expect(gl.createProgram).toHaveBeenCalledTimes(4);
  expect(screen.getByRole("button")).toBeDefined();
  expect(canvas.style.opacity).toBe("1");
});
