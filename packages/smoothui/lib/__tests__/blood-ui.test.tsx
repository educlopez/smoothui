import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BloodField from "../../components/blood-field";
import BloodHoldButton from "../../components/blood-hold-button";
import BloodProgress from "../../components/blood-progress";
import BloodTransition from "../../components/blood-transition";
import { fireEvent, render, waitFor } from "../../test-utils/render";

describe("Blood interface without a GPU", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not confirm a press that is let go early", async () => {
    const confirm = vi.fn();
    const view = render(
      <BloodHoldButton holdSeconds={0.4} onConfirm={confirm}>
        Delete
      </BloodHoldButton>,
    );
    const button = view.getByRole("button", { name: "Delete" });
    expect(button).toHaveAccessibleDescription("Press and hold to confirm");
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.pointerUp(button);
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("confirms once when the key is held long enough", async () => {
    const confirm = vi.fn();
    const view = render(
      <BloodHoldButton holdSeconds={0.2} onConfirm={confirm}>
        Delete
      </BloodHoldButton>,
    );
    const button = view.getByRole("button", { name: "Delete" });
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyDown(button, { key: "Enter", repeat: true });
    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
  });

  it("calls the hold off when the button is disabled halfway", async () => {
    const confirm = vi.fn();
    const button = (disabled: boolean) => (
      <BloodHoldButton
        disabled={disabled}
        holdSeconds={0.3}
        onConfirm={confirm}
      >
        Delete
      </BloodHoldButton>
    );
    const view = render(button(false));
    fireEvent.click(view.getByRole("button"), { detail: 0 });
    view.rerender(button(true));
    await new Promise((resolve) => {
      setTimeout(resolve, 500);
    });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("respects a cancelled press and keeps the caller's description", async () => {
    const confirm = vi.fn();
    const view = render(
      <>
        <p id="warning">This cannot be undone.</p>
        <BloodHoldButton
          aria-describedby="warning"
          holdSeconds={0.2}
          onConfirm={confirm}
          onKeyDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.preventDefault()}
        >
          Delete
        </BloodHoldButton>
      </>,
    );
    const button = view.getByRole("button");
    expect(button).toHaveAccessibleDescription(
      "This cannot be undone. Press and hold to confirm",
    );
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.keyDown(button, { key: "Enter" });
    await new Promise((resolve) => {
      setTimeout(resolve, 400);
    });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("falls back to 100 when the maximum is not a number it can use", () => {
    const view = render(
      <BloodProgress
        label="Upload"
        max={Number.POSITIVE_INFINITY}
        value={50}
      />,
    );
    expect(view.getByRole("progressbar")).toHaveAttribute(
      "aria-valuemax",
      "100",
    );
    expect(view.getByText("50%")).toBeVisible();
  });

  it("reports progress and clamps values out of range", () => {
    const view = render(<BloodProgress label="Upload" max={50} value={80} />);
    const bar = view.getByRole("progressbar", { name: "Upload" });
    expect(bar).toHaveAttribute("aria-valuenow", "50");
    expect(view.getByText("100%")).toBeVisible();
  });

  it("ties the error to the field and clears it", () => {
    const view = render(<BloodField error="Too short" label="Password" />);
    const input = view.getByLabelText("Password");
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Too short");
    view.rerender(<BloodField label="Password" />);
    expect(input).toBeValid();
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("settles when the child is not equal to itself", () => {
    const view = render(
      <BloodTransition transitionKey="a">{Number.NaN}</BloodTransition>,
    );
    expect(view.getByText("NaN")).toBeVisible();
  });

  it("changes the view straight away when it cannot draw", () => {
    const view = render(
      <BloodTransition transitionKey="a">First</BloodTransition>,
    );
    view.rerender(<BloodTransition transitionKey="b">Second</BloodTransition>);
    expect(view.getByText("Second")).toBeVisible();
    expect(view.queryByText("First")).toBeNull();
  });
});
