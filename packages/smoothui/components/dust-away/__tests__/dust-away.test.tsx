import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DustAway from "../index";

afterEach(() => vi.unstubAllGlobals());

it("can be dissolved and restored by the owner without a card or toolbar", () => {
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    matches: true,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  const done = vi.fn();
  const image = { alt: "An alpine lake", src: "/lake.webp" };
  const { rerender } = render(<DustAway {...image} onComplete={done} />);
  expect(screen.getByRole("img", { name: image.alt })).toBeVisible();
  expect(done).not.toHaveBeenCalled();
  rerender(<DustAway {...image} active onComplete={done} />);
  expect(done).toHaveBeenCalledOnce();
  expect(screen.queryByRole("img", { name: image.alt })).toBeNull();
  rerender(<DustAway {...image} onComplete={done} />);
  expect(screen.getByRole("img", { name: image.alt })).toBeVisible();
});
