import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MeadowType from "../index";

afterEach(() => vi.restoreAllMocks());

it("retains a customizable accessible label without WebGL2", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const { container, rerender } = render(
    <MeadowType text="Welcome" className="my-field" />,
  );
  expect(screen.getByText("Welcome").classList.contains("not-sr-only")).toBe(
    true,
  );
  expect(container.firstElementChild?.classList.contains("my-field")).toBe(
    true,
  );
  expect(container.querySelector("canvas")?.getAttribute("aria-hidden")).toBe(
    "true",
  );
  rerender(<MeadowType text="Hello again" />);
  expect(
    screen.getByText("Hello again").classList.contains("not-sr-only"),
  ).toBe(true);
});
