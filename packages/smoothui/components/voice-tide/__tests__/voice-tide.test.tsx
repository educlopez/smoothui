import { describe, expect, it } from "vitest";
import { render } from "../../../test-utils/render";
import VoiceTide from "../index";

describe("Voice Tide", () => {
  it("keeps a paused trace stable across incoming levels and sanitises invalid samples", () => {
    const view = render(
      <VoiceTide paused level={Number.NaN} state="listening" />
    );
    const trace = () =>
      view.container.querySelector("polyline")?.getAttribute("points");
    const points = trace();
    expect(points?.split(" ").every((pair) => pair.endsWith(",120.00"))).toBe(
      true
    );
    expect(points).not.toContain("NaN");
    view.rerender(<VoiceTide paused level={1} state="listening" />);
    expect(trace()).toEqual(points);
  });
  it("switches between a live signal and a recording with playback progress", () => {
    const view = render(<VoiceTide state="idle" />);
    expect(view.container.querySelector("svg")).toBeInTheDocument();
    view.rerender(<VoiceTide peaks={[0.2, 1, 0.4]} progress={0.5} />);
    expect(view.container.querySelector("svg")).not.toBeInTheDocument();
    const bars = view.container.querySelectorAll("span");
    expect(bars).toHaveLength(31);
    expect(bars[0]).not.toHaveClass("opacity-40");
    expect(bars[30]).toHaveClass("opacity-40");
    view.rerender(<VoiceTide peaks={[]} state="thinking" paused />);
    expect(
      view.container.querySelector("polyline")?.getAttribute("points")
    ).toBeTruthy();
  });
});
