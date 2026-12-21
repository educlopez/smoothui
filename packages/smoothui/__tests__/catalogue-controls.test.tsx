import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DownloadFold from "../components/download-fold";
import FannedPrints from "../components/fanned-prints";
import FlexReel, { ribbonHeight, ribbonSourceX } from "../components/flex-reel";
import FocusImage from "../components/focus-image";
import InkStudio from "../components/ink-studio";
import PreviewTrail from "../components/preview-trail";
import PrismReel from "../components/prism-reel";
import ReactionPicker from "../components/reaction-picker";

const images = ["Sea", "Shore", "Forest"].map((alt) => ({
  alt,
  src: `/${alt}`,
}));

it("keeps a focused preview decorative, then fades every layer on blur", () => {
  vi.useFakeTimers();
  render(
    <PreviewTrail href="/work" previews={["/coast.webp"]}>
      Work
    </PreviewTrail>,
  );
  const link = screen.getByRole("link", { name: "Work" });
  const matches = link.matches.bind(link);
  vi.spyOn(link, "matches").mockImplementation(
    (selector) => selector === ":focus-visible" || matches(selector),
  );
  fireEvent.focus(link);
  act(() => vi.advanceTimersByTime(600));
  const layers = link.querySelectorAll<HTMLElement>(
    "[aria-hidden=true] > span",
  );
  expect(layers.length).toBeGreaterThan(1);
  expect(layers[0].style.opacity).toBe("1");
  fireEvent.blur(link);
  act(() => vi.advanceTimersByTime(600));
  for (const layer of layers) {
    expect(layer.style.opacity).toBe("0");
  }
});

it("hides the thumbnail only while the enlarged photo is presented", () => {
  const { container } = render(<FocusImage src="/shore" alt="Shore" />);
  const dialog = container.querySelector("dialog");
  const thumb = container.querySelector("button img");
  const image = container.querySelector("dialog img");
  if (!(dialog && thumb && image)) {
    throw new Error("Missing preview");
  }
  const animation = { onfinish: () => undefined };
  const animate = vi.fn(() => animation);
  Object.assign(image, { animate, getAnimations: () => [] });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(320);
  Object.assign(thumb, {
    getBoundingClientRect: () => new DOMRect(10, 30, 80, 60),
  });
  Object.assign(dialog, {
    close: () => {
      dialog.open = false;
      fireEvent(dialog, new Event("close"));
    },
    showModal: () => {
      dialog.open = true;
    },
  });
  fireEvent.click(screen.getByLabelText("Enlarge Shore"));
  expect(dialog.open).toBe(true);
  expect(thumb).toHaveStyle({ visibility: "hidden" });
  fireEvent.click(screen.getByLabelText("Close preview"));
  expect(animate).toHaveBeenCalledTimes(2);
  act(() => animation.onfinish());
  expect(dialog.open).toBe(false);
  expect(thumb).not.toHaveStyle({ visibility: "hidden" });
});
beforeEach(() => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(480);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
function drag(node: Element, endX = 50) {
  Object.assign(node, { setPointerCapture: vi.fn() });
  const pointer = {
    button: 0,
    clientX: 280,
    clientY: 120,
    isPrimary: true,
    pointerId: 1,
  };
  fireEvent.pointerDown(node, pointer);
  fireEvent.pointerMove(node, { ...pointer, buttons: 1, clientX: endX });
  if (endX !== 50) {
    for (let i = 0; i < 5; i += 1) {
      fireEvent.pointerMove(node, { ...pointer, buttons: 1, clientX: endX });
    }
  }
  fireEvent.pointerUp(node, pointer);
  fireEvent.lostPointerCapture(node, pointer);
}

it("keeps the active photo flat, wraps selection and yields vertical wheel to the page", () => {
  vi.useFakeTimers();
  const select = vi.fn();
  const { unmount } = render(<FlexReel images={images} onSelection={select} />);
  const current = screen.getByRole("button", { name: "Shore", pressed: true });
  expect(current).toHaveAccessibleName("Shore");
  expect(ribbonHeight(240, 480, 200)).toBe(ribbonHeight(190, 480, 200));
  expect(ribbonHeight(12, 480, 200)).toBeGreaterThan(
    ribbonHeight(240, 480, 200),
  );
  expect(ribbonSourceX(240, 480)).toBe(240);
  expect(ribbonSourceX(12, 480)).toBeLessThan(12);
  fireEvent.keyDown(current, { key: "ArrowRight" });
  expect(select).toHaveBeenLastCalledWith(2);
  expect(
    screen.getByRole("button", { name: "Forest", pressed: true }),
  ).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Show Sea" }));
  expect(select).toHaveBeenLastCalledWith(0);
  unmount();
});

it("snaps a wheel gesture to the adjacent image and accepts a drag", () => {
  vi.useFakeTimers();
  const select = vi.fn();
  const { unmount } = render(<FlexReel images={images} onSelection={select} />);
  const current = screen.getByRole("button", { name: "Shore", pressed: true });
  expect(fireEvent.wheel(current, { deltaY: 200 })).toBe(true);
  expect(fireEvent.wheel(current, { deltaX: 212 })).toBe(false);
  act(() => vi.advanceTimersByTime(140));
  expect(select).toHaveBeenLastCalledWith(2);
  drag(screen.getByRole("button", { name: "Forest", pressed: true }), -70);
  expect(select.mock.calls.length).toBeGreaterThan(1);
  unmount();
});

it("limits the prism reel to existing slides after resizing the collection", () => {
  const select = vi.fn();
  const { rerender } = render(
    <PrismReel images={images} initialIndex={0} onSelection={select} />,
  );
  const stage = screen.getByRole("group", { name: "Photographs" });
  fireEvent.click(screen.getByLabelText("Next image"));
  expect(select).toHaveBeenLastCalledWith(1);
  drag(stage);
  expect(select).toHaveBeenLastCalledWith(2);
  expect(fireEvent.wheel(stage, { deltaY: 32 })).toBe(true);
  fireEvent.click(screen.getByLabelText("Previous image"));
  expect(select).toHaveBeenLastCalledWith(1);
  rerender(<PrismReel images={images.slice(0, 1)} />);
  expect(screen.getByLabelText("Next image")).toBeDisabled();
  rerender(<PrismReel images={[]} />);
  expect(stage).not.toBeInTheDocument();
});

it("keeps a print selected after focus leaves", () => {
  const select = vi.fn();
  render(<FannedPrints images={images} onSelection={select} />);
  const print = screen.getByRole("button", { name: "Forest" });
  fireEvent.focus(print);
  fireEvent.click(print);
  fireEvent.blur(print);
  expect(select).toHaveBeenCalledWith(2);
  expect(print).toHaveAttribute("aria-pressed", "true");
});

it("edits and exports strokes without including the toolbar in the SVG", () => {
  const changed = vi.fn();
  render(<InkStudio onChange={changed} />);
  const board = screen.getByRole("img", { name: "Drawing area" });
  Object.assign(board, { getScreenCTM: () => null });
  fireEvent.click(screen.getByLabelText("Ink brand"));
  drag(board);
  const path = board.querySelector("path");
  expect(path?.getAttribute("d")).toContain("L");
  expect(changed.mock.lastCall?.[0]).toContain("<path");
  expect(changed.mock.lastCall?.[0]).not.toContain("button");
  fireEvent.click(screen.getByLabelText("Undo stroke"));
  expect(board.querySelector("path")).toBeNull();
  fireEvent.click(screen.getByLabelText("Redo stroke"));
  expect(board.querySelector("path")).not.toBeNull();
  fireEvent.click(screen.getByLabelText("Erase stroke"));
  const original = document.elementFromPoint;
  document.elementFromPoint = () => board.querySelector("path");
  try {
    drag(board);
    expect(board.querySelector("path")).toBeNull();
  } finally {
    document.elementFromPoint = original;
  }
});

it("selects a reaction and returns to a compact trigger", () => {
  render(<ReactionPicker />);
  const trigger = screen.getByLabelText(/^React:/);
  const first = trigger.getAttribute("aria-label");
  fireEvent.click(trigger);
  const choices = screen
    .getAllByRole("button")
    .filter(
      (el) =>
        el !== trigger && !el.getAttribute("aria-label")?.startsWith("Tint:"),
    );
  fireEvent.click(choices[1]);
  expect(trigger.getAttribute("aria-label")).not.toBe(first);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});

it("cancels a preview without fetching and returns focus to the download", () => {
  vi.useFakeTimers();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<DownloadFold href="/guide.pdf" download="guide.pdf" preview />);
  const link = screen.getByRole("link");
  fireEvent.click(link);
  expect(link).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(screen.getByRole("button"));
  expect(link).toHaveFocus();
  fireEvent.click(link);
  act(() => vi.advanceTimersByTime(2030));
  expect(screen.getByRole("status")).toHaveTextContent("Complete");
  expect(fetcher).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(2300));
  expect(screen.getByRole("status")).toHaveTextContent("Download file");
});

it("retries a failed download and saves exactly the streamed bytes", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(
      new Response("hello", { headers: { "Content-Length": "5" } }),
    );
  vi.stubGlobal("fetch", fetcher);
  const save = vi.fn(() => "blob:guide");
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => undefined);
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = save;
      static revokeObjectURL = vi.fn();
    },
  );
  render(<DownloadFold href="/guide.txt" download="guide.txt" />);
  const link = screen.getByRole("link");
  fireEvent.click(link);
  await screen.findByText("Try again");
  fireEvent.click(link);
  await screen.findByText("guide.txt");
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ size: 5 }));
  expect(click).toHaveBeenCalledTimes(1);
});
