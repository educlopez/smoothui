import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";

const reduced = vi.hoisted(() => ({ value: false }));

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return { ...actual, useReducedMotion: () => reduced.value };
});

import ExposureSlider from "../index";

describe("ExposureSlider", () => {
  it("has no accessibility violations", async () => {
    reduced.value = false;
    const { container } = render(<ExposureSlider />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("keeps the decimal step value exposed on the native range", () => {
    const onChange = vi.fn();
    render(
      <ExposureSlider
        defaultValue={0}
        label="Exposure EV"
        min={-1}
        max={1}
        onChange={onChange}
        step={0.1}
      />,
    );
    const slider = screen.getByRole("slider", { name: "Exposure EV" });
    fireEvent.change(slider, { target: { value: "0.3" } });
    expect(slider).toHaveValue("0.3");
    expect(onChange).toHaveBeenLastCalledWith(0.3);
  });

  it("renders without throwing", () => {
    reduced.value = false;
    const { container } = render(<ExposureSlider />);
    expect(container).toBeInTheDocument();
  });

  it("keeps hook order stable when reduced motion toggles between renders", () => {
    reduced.value = false;
    const { rerender } = render(<ExposureSlider />);
    reduced.value = true;
    expect(() => rerender(<ExposureSlider />)).not.toThrow();
    reduced.value = false;
    expect(() => rerender(<ExposureSlider />)).not.toThrow();
  });
});
