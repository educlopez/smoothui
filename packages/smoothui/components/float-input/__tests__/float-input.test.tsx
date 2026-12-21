import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import FloatInput from "../index";

describe("FloatInput", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<FloatInput label="Email" />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<FloatInput label="Email" />);
    expect(container).toBeInTheDocument();
  });

  it("preserves native email props and exposes the input ref", () => {
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();
    const { getByRole } = render(
      <FloatInput
        aria-describedby="hint"
        id="email"
        label="Email"
        name="email"
        onChange={onChange}
        ref={ref}
        required
        type="email"
      />,
    );
    const field = getByRole("textbox", { name: "Email" });
    expect(ref.current).toBe(field);
    expect(field).toHaveAttribute("type", "email");
    expect(field).toHaveAttribute("aria-describedby", "hint");
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value: "alex@example.com" } });
    expect(onChange).toHaveBeenLastCalledWith("alex@example.com");
    expect(field).toHaveValue("alex@example.com");
  });
});
