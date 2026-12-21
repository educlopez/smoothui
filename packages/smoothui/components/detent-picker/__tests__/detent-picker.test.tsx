import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "../../../test-utils/render";
import DetentPicker from "../index";

const options = ["Reed", "Ash", "Oak"];

describe("DetentPicker", () => {
  it("updates the readable option when the consumer only listens", () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <DetentPicker onChange={onChange} options={options} />,
    );
    const input = getByRole("slider");
    fireEvent.change(input, { target: { value: "2" } });
    expect(onChange).toHaveBeenCalledWith(2);
    expect(input.getAttribute("aria-valuetext")).toBe("Oak");
  });
  it("leaves a controlled value with its owner", () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <DetentPicker onChange={onChange} value={1} options={options} />,
    );
    const input = getByRole("slider");
    fireEvent.change(input, { target: { value: "0" } });
    expect(onChange).toHaveBeenCalledWith(0);
    expect(input.getAttribute("aria-valuetext")).toBe("Ash");
  });
});
