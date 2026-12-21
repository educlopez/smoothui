import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PhotoStack from "..";

vi.mock("motion/react", async (load) => ({
  ...(await load<typeof import("motion/react")>()),
  useReducedMotion: () => true,
}));

const first = { alt: "Cove", id: "cove", src: "/cove.webp" };
const second = { alt: "Dunes", id: "dunes", src: "/dunes.webp" };
const third = { alt: "Forest", id: "forest", src: "/forest.webp" };

afterEach(cleanup);

it("preserves focus, reports each cycle exactly once under Strict Mode and accepts new photo ids", () => {
  const onCycle = vi.fn();
  const { rerender } = render(
    <PhotoStack onCycle={onCycle} photos={[first, second]} />,
    { reactStrictMode: true },
  );
  const button = screen.getByRole("button", { name: /cove/i });
  button.focus();
  fireEvent.click(button);
  expect(onCycle).toHaveBeenCalledExactlyOnceWith(["dunes", "cove"]);
  expect(screen.getByRole("button", { name: /dunes/i })).toBe(button);
  expect(button).toHaveFocus();

  rerender(<PhotoStack onCycle={onCycle} photos={[second, third]} />);
  fireEvent.click(button);
  expect(onCycle).toHaveBeenLastCalledWith(["forest", "dunes"]);
  expect(screen.getByRole("button", { name: /forest/i })).toBe(button);
  rerender(<PhotoStack photos={[third]} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.getByText("Forest")).toBeInTheDocument();
});
