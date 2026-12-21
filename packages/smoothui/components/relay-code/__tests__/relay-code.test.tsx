import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import RelayCode from "../index";
import { getCodeFrame } from "../scramble";

afterEach(() => vi.unstubAllGlobals());

it("preserves separators and progressively locks the leading characters", () => {
  const value = "HN4P-Q7KD";
  const early = getCodeFrame(value, 1);
  const mid = getCodeFrame(value, 6);
  expect(early.locked).toBe("");
  expect(early.shifting.charAt(4)).toBe("-");
  expect(early.shifting).not.toBe(value);
  expect(mid.locked).toBe("HN4P-");
  expect(getCodeFrame(value, null)).toEqual({ locked: value, shifting: "" });
});

it("copies only a settled code and confirms after the clipboard write", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const refresh = vi.fn().mockResolvedValue("HN4P-Q7KD");
  render(<RelayCode defaultValue="V6KM-R8NP" onRegenerate={refresh} />);
  const copy = screen.getByRole("button", { name: "Copy code" });
  await act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Regenerate code" }));
  });
  expect(refresh).toHaveBeenCalledWith("V6KM-R8NP");
  expect(copy.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(copy);
  expect(writeText).not.toHaveBeenCalled();
  await waitFor(() => expect(copy.getAttribute("aria-disabled")).toBe("false"));
  await act(() => {
    fireEvent.click(copy);
  });
  expect(writeText).toHaveBeenCalledWith("HN4P-Q7KD");
  expect(screen.getByRole("status").textContent).toBe("Code copied");
  expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
});

it("keeps the previous code when refresh fails and never falsely reports copying", async () => {
  const writeText = vi.fn().mockRejectedValue(new Error("Clipboard denied"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const refresh = vi.fn().mockRejectedValue(new Error("Could not refresh"));
  render(<RelayCode defaultValue="V6KM-R8NP" onRegenerate={refresh} />);
  await act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Regenerate code" }));
  });
  expect(screen.getByRole("status").textContent).toBe(
    "Could not generate a code",
  );
  expect(screen.getByText("V6KM-R8NP")).toBeDefined();

  await act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
  });
  expect(writeText).toHaveBeenCalledWith("V6KM-R8NP");
  expect(screen.getByRole("status").textContent).toBe(
    "Could not copy the code",
  );
});
