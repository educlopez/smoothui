import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "../../../test-utils/render";
import HelpfulPulse from "../index";

describe("HelpfulPulse", () => {
  it("reports the vote and trimmed comment before offering undo", () => {
    const onResponse = vi.fn(),
      onComment = vi.fn();
    const { getByRole } = render(
      <HelpfulPulse onResponse={onResponse} onComment={onComment} />
    );
    fireEvent.click(getByRole("button", { name: "Not helpful" }));
    expect(onResponse).toHaveBeenCalledWith(false);
    fireEvent.change(getByRole("textbox"), {
      target: { value: "  More detail  " },
    });
    fireEvent.click(getByRole("button", { name: "Send comment" }));
    expect(onComment).toHaveBeenCalledWith(false, "More detail");
    fireEvent.click(getByRole("button", { name: "Undo" }));
    expect(onResponse).toHaveBeenLastCalledWith(null);
  });
  it("returns to the question on Escape without submitting", () => {
    const onComment = vi.fn();
    const { getByRole, queryByRole } = render(
      <HelpfulPulse onComment={onComment} />
    );
    fireEvent.click(getByRole("button", { name: "Helpful" }));
    fireEvent.keyDown(getByRole("textbox"), { key: "Escape" });
    expect(queryByRole("textbox")).toBeNull();
    expect(onComment).not.toHaveBeenCalled();
  });
});
