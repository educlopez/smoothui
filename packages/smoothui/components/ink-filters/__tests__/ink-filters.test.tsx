import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import InkFilters from "../index";

const options = [
  { label: "Cycling", value: "cycling" },
  { label: "Tennis", value: "tennis" },
  { label: "Running", value: "running" },
];

it("clusters the toggled filters and restores focus when a chip moves", () => {
  const change = vi.fn();
  render(<InkFilters count={24} onValueChange={change} options={options} />);
  const tennis = screen.getByRole("button", { name: "Tennis" });
  const cycling = screen.getByRole("button", { name: "Cycling" });
  tennis.focus();
  fireEvent.click(tennis);
  expect(document.activeElement).toBe(tennis);
  expect(tennis.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(cycling);
  expect(change).toHaveBeenLastCalledWith(["tennis", "cycling"]);
  fireEvent.click(tennis);
  expect(change).toHaveBeenLastCalledWith(["cycling"]);
  const ordered = within(screen.getByRole("group")).getAllByRole("button");
  expect(ordered[0]).toBe(cycling);
  expect(tennis.getAttribute("aria-pressed")).toBe("false");
});

it("does not commit a controlled selection until the caller updates it", () => {
  const change = vi.fn();
  const { rerender } = render(
    <InkFilters
      count={24}
      onValueChange={change}
      options={options}
      value={[]}
    />,
  );
  const cycling = screen.getByRole("button", { name: "Cycling" });
  fireEvent.click(cycling);
  expect(change).toHaveBeenCalledWith(["cycling"]);
  expect(cycling.getAttribute("aria-pressed")).toBe("false");
  rerender(
    <InkFilters
      count={17}
      onValueChange={change}
      options={options}
      value={["cycling"]}
    />,
  );
  expect(cycling.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("status").textContent).toBe("17 results");
});

it("honors disabled filters and exposes a formatted result", () => {
  const change = vi.fn();
  render(
    <InkFilters
      count={1250}
      formatCount={(count) => count.toLocaleString("en-US")}
      onValueChange={change}
      options={[{ disabled: true, label: "Cycling", value: "cycling" }]}
    />,
  );
  const cycling = screen.getByRole("button", { name: "Cycling" });
  expect(cycling.hasAttribute("disabled")).toBe(true);
  fireEvent.click(cycling);
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toBe("1,250 results");
});
