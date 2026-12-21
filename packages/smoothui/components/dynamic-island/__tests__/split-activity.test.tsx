import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SplitActivity } from "../split-activity";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps the confirmation visible while the badge separates and rejoins", () => {
  let frameId = 0;
  let now = performance.now();
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (paint: FrameRequestCallback) => {
    frames.set(++frameId, paint);
    return frameId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  function advance(count: number) {
    for (let i = 0; i < count; i++) {
      now += 16;
      const batch = [...frames.values()];
      frames.clear();
      for (const paint of batch) {
        paint(now);
      }
    }
  }

  const { container } = render(<SplitActivity />);
  const badge = container.querySelector<HTMLElement>("[data-split-badge]");
  const pill = container.querySelector<HTMLElement>("[data-split-pill]");
  expect(badge?.style.transform).toBe("translateX(27px)");
  fireEvent.click(screen.getByRole("button", { name: "Start review" }));
  act(() => advance(10));
  expect(badge?.style.transform).not.toBe("translateX(27px)");
  expect(badge?.style.transform).not.toBe("translateX(0px)");
  expect(pill?.style.transform).not.toBe("scaleX(1)");
  expect(container.querySelector("[data-split-content]")).toHaveTextContent(
    "Review handoff",
  );
  act(() => advance(37));
  expect(badge?.style.transform).toBe("translateX(0px)");
  fireEvent.keyDown(screen.getByRole("button", { name: "Review handoff" }), {
    key: "Escape",
  });
  act(() => advance(45));
  expect(badge?.style.transform).toBe("translateX(27px)");
});

it("ignores an abandoned confirmation and recovers from a rejected one", async () => {
  let complete: (() => void) | undefined;
  const onConfirm = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          complete = resolve;
        }),
    )
    .mockRejectedValueOnce(new Error("Unavailable"))
    .mockResolvedValueOnce(undefined);
  render(<SplitActivity onConfirm={onConfirm} />);

  fireEvent.click(screen.getByRole("button", { name: "Start review" }));
  fireEvent.click(screen.getByRole("button", { name: "Review handoff" }));
  const working = screen.getByRole("button", { name: "Working" });
  expect(working).toHaveAttribute("aria-busy", "true");
  fireEvent.click(working);
  expect(onConfirm).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(working, { key: "Escape" });
  await act(async () => complete?.());
  expect(screen.getByRole("button", { name: "Start review" })).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Start review" }));
  fireEvent.click(screen.getByRole("button", { name: "Review handoff" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Review handoff" }),
  );
  fireEvent.click(await screen.findByRole("button", { name: "All done" }));
  expect(screen.getByRole("button", { name: "Start review" })).toBeVisible();
});
