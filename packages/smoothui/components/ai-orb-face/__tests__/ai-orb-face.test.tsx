import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import type { AIState } from "../../ai-core";
import AIOrbFace from "../index";

const ALL_STATES: AIState[] = [
  "idle",
  "listening",
  "thinking",
  "streaming",
  "done",
  "error",
];

const countEyeRects = (container: HTMLElement) =>
  [...container.querySelectorAll("rect")].length;

describe("AIOrbFace", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <AIOrbFace aria-label="Assistant is thinking" state="thinking" />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders in every state without throwing", () => {
    for (const state of ALL_STATES) {
      const { container } = render(<AIOrbFace state={state} />);
      expect(container.querySelector("svg")).not.toBeNull();
    }
  });

  it("draws two happy arcs for the done state", () => {
    const done = render(<AIOrbFace state="done" />);
    expect(countEyeRects(done.container)).toBe(0);
    expect(done.container.querySelectorAll("g path")).toHaveLength(2);
  });

  it("still exposes spiral eyes through the custom expression API", () => {
    const { container } = render(
      <AIOrbFace expression="dizzy" state="error" />
    );
    expect(countEyeRects(container)).toBe(0);
    expect(container.querySelectorAll("path").length).toBeGreaterThan(0);
  });

  it("widens while listening and puts a waveform beside the speaking pose", () => {
    const speaking = render(<AIOrbFace state="streaming" />);
    const idle = render(<AIOrbFace state="idle" />);
    const listening = render(<AIOrbFace state="listening" />);
    const heightOf = (container: HTMLElement) =>
      Number(container.querySelector("rect")?.getAttribute("height") ?? 0);
    expect(
      listening.container.querySelector("[data-pose=listening]")
    ).not.toBeNull();
    expect(heightOf(idle.container)).toBeLessThan(
      heightOf(listening.container)
    );
    expect(
      speaking.container.querySelector(".sui-agent-orb-cue-wave path")
    ).not.toBeNull();
  });

  it("is asymmetric while thinking", () => {
    // Doubt is the two eyes disagreeing — the whole reason each eye carries its
    // own shape rather than the pair sharing one.
    const { container } = render(<AIOrbFace state="thinking" />);
    const [left, right] = [...container.querySelectorAll("rect")];
    expect(left.getAttribute("height")).not.toBe(right.getAttribute("height"));
  });

  it("takes an expression directly, overriding state", () => {
    const { container } = render(
      <AIOrbFace expression="surprised" state="idle" />
    );
    const idle = render(<AIOrbFace state="idle" />);
    const w = (c: HTMLElement) =>
      Number(c.querySelector("rect")?.getAttribute("width") ?? 0);
    expect(w(container)).toBeLessThan(w(idle.container));
  });

  it("accepts a pair of eye shapes that is not a preset", () => {
    const { container } = render(
      <AIOrbFace
        expression={{ left: { h: 0.2, w: 2 }, right: { h: 1, w: 1 } }}
      />
    );
    const [left, right] = [...container.querySelectorAll("rect")];
    expect(Number(left.getAttribute("width"))).toBeGreaterThan(
      Number(right.getAttribute("width"))
    );
  });

  it("paints the clipped portfolio material below the SVG eyes without WebGL", () => {
    const { container } = render(<AIOrbFace />);
    const body = container.querySelector(".sui-agent-orb-face-acting");
    expect(body?.querySelector("[data-siri-orb-clip]")).not.toBeNull();
    expect(body?.querySelector("svg.sui-agent-orb-face-eyes")).not.toBeNull();
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("has no mouth", () => {
    const { container } = render(<AIOrbFace state="idle" />);
    expect(container.querySelectorAll("path, line")).toHaveLength(0);
  });

  it("stays hidden from assistive tech when it is decorative", () => {
    const { container } = render(<AIOrbFace />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true"
    );
  });

  it("becomes a labelled image when given an aria-label", () => {
    render(<AIOrbFace aria-label="Assistant is thinking" state="thinking" />);
    expect(
      screen.getByRole("img", { name: "Assistant is thinking" })
    ).toBeInTheDocument();
  });
});
