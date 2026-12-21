import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import VoiceBloom from "../index";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => vi.restoreAllMocks());

it("requests input only on activation and invokes the supplied finish action", () => {
  const start = vi.fn();
  const finish = vi.fn();
  const { rerender } = render(<VoiceBloom onStart={start} onStop={finish} />);
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
  expect(start).toHaveBeenCalledOnce();
  rerender(<VoiceBloom onStart={start} onStop={finish} state="listening" />);
  expect(screen.getByRole("status").textContent).toBe("Listening…");
  fireEvent.click(screen.getByRole("button", { name: "Finish voice input" }));
  expect(finish).toHaveBeenCalledOnce();
});

it("submits a trimmed typed prompt and returns to the voice control", () => {
  const send = vi.fn();
  render(<VoiceBloom onStart={vi.fn()} onSubmit={send} />);
  const input = screen.getByRole("textbox", { name: "Prompt" });
  fireEvent.change(input, { target: { value: "  Summarize this  " } });
  fireEvent.click(screen.getByRole("button", { name: "Send prompt" }));
  expect(send).toHaveBeenCalledExactlyOnceWith("Summarize this");
  expect(
    screen.getByRole("button", { name: "Start voice input" }),
  ).toBeDefined();
});

it("announces a processing transcript and restores focus when canceled", () => {
  const cancel = vi.fn();
  render(
    <VoiceBloom
      onCancel={cancel}
      onStart={vi.fn()}
      state="processing"
      transcript="SmoothUI"
    />,
  );
  expect(screen.getByRole("status").textContent).toBe("Processing… SmoothUI");
  fireEvent.click(screen.getByRole("button", { name: "Cancel voice input" }));
  expect(cancel).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Processing voice input" }),
  );
});
