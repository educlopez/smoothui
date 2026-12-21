import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CinderCard from "../index";

const source = { alt: "An alpine lake", src: "/lake.webp" };

afterEach(() => vi.unstubAllGlobals());

it("exposes progress before presenting the image actions", () => {
  const remove = vi.fn();
  const { rerender } = render(
    <CinderCard {...source} onDelete={remove} progress={0.45} />,
  );
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    "45",
  );
  expect(screen.queryByRole("button", { name: "Delete image" })).toBeNull();
  rerender(<CinderCard {...source} onDelete={remove} />);
  expect(screen.getByRole("img", { name: source.alt })).toBeDefined();
  expect(screen.getByRole("button", { name: "Delete image" })).toBeDefined();
});

it("deletes immediately in reduced motion and sends favorite changes to the caller", () => {
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    matches: true,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  const remove = vi.fn();
  const favorite = vi.fn();
  render(<CinderCard {...source} onDelete={remove} onLikedChange={favorite} />);
  fireEvent.click(screen.getByRole("button", { name: "Favorite image" }));
  expect(favorite).toHaveBeenCalledExactlyOnceWith(true);
  fireEvent.click(screen.getByRole("button", { name: "Delete image" }));
  expect(remove).toHaveBeenCalledOnce();
  expect(screen.queryByRole("img", { name: source.alt })).toBeNull();
});
