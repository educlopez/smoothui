import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import InfiniteSlider from "../index";

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useInView: () => true };
});

vi.mock("react-use-measure", () => ({
  default: () => [() => undefined, { height: 80, width: 360 }],
}));

afterEach(() => vi.restoreAllMocks());

describe("InfiniteSlider", () => {
  it("starts a frame loop only while active and cancels it when paused", () => {
    const schedule = vi
      .spyOn(window, "requestAnimationFrame")
      .mockReturnValue(22);
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const { rerender } = render(
      <InfiniteSlider paused>
        <span>One</span>
      </InfiniteSlider>,
    );
    expect(schedule).not.toHaveBeenCalled();
    rerender(
      <InfiniteSlider>
        <span>One</span>
      </InfiniteSlider>,
    );
    expect(schedule).toHaveBeenCalledTimes(1);
    rerender(
      <InfiniteSlider paused>
        <span>One</span>
      </InfiniteSlider>,
    );
    expect(cancel).toHaveBeenCalledWith(22);
  });

  it("does not schedule animation when speed is zero", () => {
    const schedule = vi.spyOn(window, "requestAnimationFrame");
    render(
      <InfiniteSlider speed={0}>
        <span>One</span>
      </InfiniteSlider>,
    );
    expect(schedule).not.toHaveBeenCalled();
  });

  it("renders without throwing", () => {
    const { container } = render(
      <InfiniteSlider>
        <span>One</span>
        <span>Two</span>
      </InfiniteSlider>,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <InfiniteSlider>
        <span>One</span>
        <span>Two</span>
      </InfiniteSlider>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
