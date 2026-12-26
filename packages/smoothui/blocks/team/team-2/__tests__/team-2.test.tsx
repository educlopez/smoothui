import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../../test-utils/render";
import Block from "../index";

describe("Team2", () => {
  it("renders without throwing", () => {
    const { container } = render(<Block />);
    expect(container).toBeInTheDocument();
  });

  it("moves by the rendered card width and stops at the last card", () => {
    const { container, getByRole } = render(<Block />);
    const track = container.querySelector('[data-slot="carousel-content"]');
    const card = track?.firstElementChild;
    if (!(track && card)) {
      throw new Error("Missing carousel track or card");
    }

    const scrollBy = vi.fn();
    Object.defineProperties(track, {
      clientWidth: { value: 320 },
      scrollBy: { value: scrollBy },
      scrollWidth: { value: 960 },
    });
    Object.defineProperty(card, "getBoundingClientRect", {
      value: () => ({ width: 320 }),
    });
    fireEvent.scroll(track);
    const next = getByRole("button", { name: "Next slide" });
    const previous = getByRole("button", { name: "Previous slide" });
    expect(previous).toBeDisabled();
    fireEvent.click(next);
    expect(scrollBy).toHaveBeenCalledWith(
      expect.objectContaining({ left: 320 }),
    );
    track.scrollLeft = 640;
    fireEvent.scroll(track);
    expect(next).toBeDisabled();
    fireEvent.click(previous);
    expect(scrollBy).toHaveBeenCalledWith(
      expect.objectContaining({ left: -320 }),
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Block />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
