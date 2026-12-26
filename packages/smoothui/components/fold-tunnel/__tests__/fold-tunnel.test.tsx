import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FoldTunnel from "../index";

const items = [
  {
    href: "/first",
    label: "First",
    motion: "scan" as const,
    src: "/first.webp",
  },
  { href: "/second", label: "Second", src: "/second.webp" },
  { href: "/third", label: "Third", src: "/third.webp" },
];

function setup() {
  vi.useFakeTimers();
  const images: HTMLImageElement[] = [];
  vi.stubGlobal(
    "Image",
    vi.fn(function createImage() {
      const image = document.createElement("img");
      Object.defineProperties(image, {
        naturalHeight: { value: 512 },
        naturalWidth: { value: 512 },
      });
      images.push(image);
      return image;
    }),
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private readonly callback: IntersectionObserverCallback;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
      }
      observe() {
        this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      disconnect = vi.fn();
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(
    800,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(
    240,
  );
  const api = {
    checkFramebufferStatus: () => 1,
    createBuffer: () => ({}),
    createFramebuffer: () => ({}),
    createProgram: () => ({}),
    createShader: () => ({}),
    createTexture: () => ({}),
    deleteProgram: vi.fn(),
    deleteTexture: vi.fn(),
    drawArrays: vi.fn(),
    FRAMEBUFFER_COMPLETE: 1,
    generateMipmap: vi.fn(),
    getParameter: () => 4096,
    getProgramParameter: () => true,
    getShaderParameter: () => true,
    getUniformLocation: (_: unknown, name: string) => name,
    uniform3f: vi.fn(),
    viewport: vi.fn(),
  };
  const gl = new Proxy(api, {
    get(target, key) {
      return key in target ? target[key as keyof typeof api] : () => undefined;
    },
  });
  const ctx = {
    fillRect: vi.fn(),
    getImageData: () => ({ data: [255, 0, 0, 255] }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    type: string,
  ) =>
    type === "2d" ? ctx : gl) as unknown as HTMLCanvasElement["getContext"]);
  return { api, images };
}
const advance = (ms = 16) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("waits for the initial textures, composites one copy per item and releases both passes", () => {
  const { api, images } = setup();
  const { unmount } = render(
    <FoldTunnel items={items} loadingPreview="Loading" prism={1} />,
  );
  const stage = screen.getByRole("group");
  advance();
  expect(stage).toHaveAttribute("data-tunnel-state", "loading");
  expect(api.drawArrays).not.toHaveBeenCalled();
  for (const image of images) {
    fireEvent.load(image);
  }
  advance();
  expect(stage).toHaveAttribute("data-tunnel-state", "ready");
  expect(api.generateMipmap).toHaveBeenCalledTimes(3);
  expect(api.drawArrays).toHaveBeenCalledTimes(4);
  expect(api.viewport).toHaveBeenLastCalledWith(0, 0, 1000, 300);
  expect(api.uniform3f).toHaveBeenCalledWith("accent", 1, 0, 0);
  const link = screen.getByRole("link");
  link.focus();
  fireEvent.keyDown(link, { key: "ArrowLeft" });
  advance(1000);
  expect(link).toHaveAttribute("href", "/third");
  fireEvent.keyDown(link, { key: "ArrowRight" });
  advance(1000);
  expect(link).toHaveAttribute("href", "/first");
  unmount();
  expect(api.deleteTexture).toHaveBeenCalledTimes(4);
  expect(api.deleteProgram).toHaveBeenCalledTimes(2);
  expect(images[0].onload).toBeNull();
});

it("keeps vertical scroll native and announces a captured horizontal drag", () => {
  const { images } = setup();
  render(<FoldTunnel autoPlay={false} items={items} />);
  for (const image of images) {
    fireEvent.load(image);
  }
  advance();
  const stage = screen.getByRole("group");
  expect(fireEvent.wheel(stage, { deltaY: 10 })).toBe(true);
  expect(fireEvent.wheel(stage, { deltaX: 20 })).toBe(false);
  advance();
  stage.setPointerCapture = vi.fn();
  const pointer = {
    button: 0,
    clientX: 100,
    clientY: 20,
    isPrimary: true,
    pointerId: 5,
  };
  fireEvent.pointerDown(stage, pointer);
  fireEvent.pointerMove(stage, { ...pointer, clientX: 97 });
  expect(stage.setPointerCapture).not.toHaveBeenCalled();
  fireEvent.pointerMove(stage, { ...pointer, clientX: 50 });
  expect(stage.setPointerCapture).toHaveBeenCalledWith(5);
  fireEvent.pointerCancel(stage, pointer);
  advance();
  expect(screen.getByRole("status")).toHaveTextContent("Second, 2 of 3");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/second");
});

it.each(["error", "timeout", "context loss"])(
  "shows native links on %s",
  (reason) => {
    const { images } = setup();
    const { container } = render(
      <FoldTunnel items={items} loadingPreview="Loading" />,
    );
    if (reason === "timeout") {
      advance(6600);
    } else if (reason === "error") {
      for (const image of images) {
        fireEvent.error(image);
      }
      advance();
    } else {
      for (const image of images) {
        fireEvent.load(image);
      }
      advance();
      const canvas = container.querySelector("canvas");
      if (canvas) {
        fireEvent(canvas, new Event("webglcontextlost"));
      }
    }
    expect(screen.getByRole("group")).toHaveAttribute(
      "data-tunnel-state",
      "fallback",
    );
    expect(screen.getByRole("list", { name: "Browse images" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getByAltText("First")).toHaveAttribute("src", "/first.webp");
  },
);
