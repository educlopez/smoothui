import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LiquidCluster from "../../liquid-cluster";
import PrismBeam from "../../prism-beam";
import VoiceTide from "../../voice-tide";
import WaveShift from "../../wave-shift";
import MotionSwitch, { switchPresets } from "..";

const preference = vi.hoisted(() => ({ reduce: false }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => preference.reduce,
}));

describe("Motion library contracts", () => {
  it("only adds the diffuse beam when requested", () => {
    const { container, rerender } = render(<PrismBeam>Pick</PrismBeam>);
    expect(container.querySelector(".blur-md")).toBeNull();
    rerender(<PrismBeam glow>Pick</PrismBeam>);
    expect(container.querySelector(".blur-md")).not.toBeNull();
    expect(screen.getAllByText("Pick")).toHaveLength(1);
  });

  it("highlights played bars without leaking invalid peaks into styles", () => {
    const peaks = [Number.NaN, 0.5, 2];
    const { container, rerender } = render(
      <VoiceTide peaks={peaks} progress={0} />
    );
    expect(container.querySelectorAll(".opacity-40")).toHaveLength(31);
    expect(container.innerHTML).not.toContain("NaN");
    rerender(<VoiceTide peaks={peaks} progress={1} />);
    expect(container.querySelectorAll(".opacity-40")).toHaveLength(0);
  });
  it("gives each droplet group its own filter", () => {
    const { container } = render(
      <>
        <LiquidCluster expanded />
        <LiquidCluster expanded={false} />
      </>
    );
    const filters = Array.from(
      container.querySelectorAll("filter"),
      (filter) => filter.id
    );
    expect(new Set(filters).size).toBe(2);
  });
  it("clamps audio samples and ignores non-finite inputs", () => {
    const sample = (level: number) => (
      <VoiceTide level={level} state="listening" />
    );
    const idle = renderToStaticMarkup(sample(Number.NaN));
    expect(renderToStaticMarkup(sample(-2))).toBe(idle);
    const full = renderToStaticMarkup(sample(1));
    expect(full).not.toBe(idle);
    expect(renderToStaticMarkup(sample(42))).toBe(full);
  });
  it("keeps outgoing content inert during overlap", () => {
    preference.reduce = false;
    const { rerender } = render(
      <MotionSwitch scene="a">
        <button type="button">Before</button>
      </MotionSwitch>
    );
    rerender(
      <MotionSwitch scene="b">
        <button type="button">After</button>
      </MotionSwitch>
    );
    expect(screen.getByText("Before").closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("button")).toHaveTextContent("After");
  });
  it("skips the wave and every exit pose for reduced motion", () => {
    preference.reduce = true;
    const { container, rerender } = render(
      <WaveShift scene="a">Ready</WaveShift>
    );
    expect(screen.getByText("Ready")).toHaveStyle({ clipPath: "none" });
    rerender(<WaveShift scene="b">Next</WaveShift>);
    expect(screen.getByText("Next")).toHaveStyle({ clipPath: "none" });
    for (const preset of Object.keys(
      switchPresets
    ) as (keyof typeof switchPresets)[]) {
      rerender(
        <MotionSwitch scene={preset} preset={preset} reverse>
          {preset}
        </MotionSwitch>
      );
      expect(container.textContent).toBe(preset);
      expect(container.querySelector("[inert]")).toBeNull();
    }
  });
});
