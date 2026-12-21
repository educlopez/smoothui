import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import ContourNav from "../index";
import { makeRail, railX } from "../rail";

it("keeps a local bend and does not double it on overlapping rows", () => {
  const rail = {
    active: 30,
    height: 105,
    hover: 75,
    hoverStrength: 0.7,
    span: 16,
    strength: 0.8,
  };
  expect(railX(0, rail)).toBe(2);
  expect(railX(75, rail)).toBeCloseTo(6.9);
  expect(railX(30, { ...rail, hover: 30 })).toBeLessThan(9);
  expect(makeRail(rail)).toContain("105.00");
});

it("keeps selection separate from pointer hover and preserves native links", () => {
  const select = vi.fn();
  const items = [
    { href: "#text", label: "Text", value: "text" },
    { label: "Background", value: "bg" },
  ];
  const { rerender } = render(
    <ContourNav items={items} current="text" onSelect={select} />,
  );
  const text = screen.getByRole("link", { name: "Text" });
  const second = screen.getByRole("button", { name: "Background" });
  fireEvent.pointerMove(second, {
    clientX: 20,
    clientY: 20,
    pointerType: "mouse",
  });
  expect(text.getAttribute("aria-current")).toBe("location");
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(second);
  expect(select).toHaveBeenCalledWith("bg");
  expect(second.getAttribute("aria-pressed")).toBe("false");
  rerender(<ContourNav items={items} current="bg" onSelect={select} />);
  expect(second.getAttribute("aria-pressed")).toBe("true");
  expect(text.getAttribute("href")).toBe("#text");
});
