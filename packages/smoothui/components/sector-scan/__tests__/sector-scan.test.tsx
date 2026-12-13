import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import SectorScan, { type Sector } from "../index";

const items: Sector[] = [
  { id: "apps", label: "Apps", size: 15, tone: "blue" },
  { clearable: true, id: "cache", label: "Caches", size: 4, tone: "amber" },
];

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("shows caller data and toggles a category without needing a canvas", () => {
  render(<SectorScan capacity={32} items={items} />);
  expect(screen.getByText("19.0 GB")).toBeDefined();
  const apps = screen.getByRole("button", { name: "Apps 15.0 GB" });
  fireEvent.click(apps);
  expect(apps.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(apps);
  expect(apps.getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByRole("button", { name: "Clear caches" })).toBeNull();
});

it("gives the caller only removable ids in reduced motion", () => {
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    matches: true,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  const clear = vi.fn();
  render(<SectorScan capacity={32} items={items} onClear={clear} />);
  fireEvent.click(screen.getByRole("button", { name: "Clear caches" }));
  expect(clear).toHaveBeenCalledExactlyOnceWith(["cache"]);
  expect(screen.getByText("19.0 GB")).toBeDefined();
});
