// Motion caches the reduced-motion preference once per module context, so the tests that need motion allowed live
// in their own file, where nothing ever asks for reduced motion.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "../../../test-utils/render";
import { RadialArea, RadialChart, RadialLine, RadialScrubber } from "../index";

const HOURS = Array.from({ length: 24 }, (_, h) => ({
  steps: h <= 17 ? 100 + h * 10 : null,
  time: String(h).padStart(2, "0"),
}));

const SERIES = [{ dataKey: "steps", label: "Steps" }];

afterEach(() => {
  vi.useRealTimers();
});

describe("RadialChart with motion", () => {
  it("pulses the now marker, then settles after five seconds", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { container } = render(
      <RadialChart animate={false} data={HOURS} series={SERIES}>
        <RadialLine dataKey="steps" pulse />
      </RadialChart>,
    );
    const marker = container.querySelector('[data-mark="now-marker"]');
    expect(marker?.querySelectorAll("circle")).toHaveLength(2);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(marker?.querySelectorAll("circle")).toHaveLength(1);
  });

  it("sweeps the arc in, then shows the delayed line and its now marker", async () => {
    const { container } = render(
      <RadialChart animationDuration={40} data={HOURS} series={SERIES}>
        <RadialLine dataKey="steps" enterDelay={0.02} />
      </RadialChart>,
    );
    expect(container.querySelector('[data-mark="now-marker"]')).toBeNull();
    await waitFor(() =>
      expect(
        container.querySelector('[data-mark="now-marker"]'),
      ).not.toBeNull(),
    );
  });

  it("springs the crosshair and the riding dots to the hovered bin", async () => {
    const { container } = render(
      <RadialChart animate={false} data={HOURS} series={SERIES}>
        <RadialScrubber spring={{ damping: 30, mass: 1, stiffness: 600 }} />
        <RadialLine
          dataKey="steps"
          markerMotion="spring"
          markerSpring={{ damping: 20, stiffness: 500 }}
        />
        <RadialArea dataKey="steps" />
      </RadialChart>,
    );
    const plot = screen.getByRole("group");
    const line = container.querySelector(
      '[data-slot="radial-scrubber"] line',
    ) as SVGLineElement;
    const restX2 = line.getAttribute("x2");
    fireEvent.keyDown(plot, { key: "Home" });
    expect(container.querySelectorAll('[data-mark="active-dot"]')).toHaveLength(
      2,
    );
    await waitFor(() => expect(line.getAttribute("x2")).not.toBe(restX2));
    fireEvent.keyDown(plot, { key: "End" });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("23:"),
    );
  });
});
