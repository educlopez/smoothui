// Motion caches the reduced-motion preference once per module context, so the sweep test lives in its own file,
// where nothing ever asks for reduced motion.
import { describe, expect, it } from "vitest";
import { render, waitFor } from "../../../test-utils/render";
import { Gauge } from "../index";

describe("Gauge with motion", () => {
  it("sweeps the fill in from zero, then to each new value", async () => {
    const { container, rerender } = render(
      <Gauge
        enterStaggerScale={0.25}
        enterTransition={{ duration: 0.05, type: "tween" }}
        totalNotches={10}
        value={80}
      />,
    );
    const lit = () =>
      container.querySelectorAll('[data-mark="notch"][data-lit="true"]').length;
    expect(lit()).toBe(0);
    await waitFor(() => expect(lit()).toBe(8));
    rerender(
      <Gauge
        enterTransition={{ duration: 0.05, type: "tween" }}
        totalNotches={10}
        value={30}
      />,
    );
    await waitFor(() => expect(lit()).toBe(3));
  });
});
