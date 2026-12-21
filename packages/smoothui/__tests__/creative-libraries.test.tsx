import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import ElementFlow, { ElementTransition } from "../components/element-flow";
import LenticularPrint from "../components/lenticular-print";
import PaperFan from "../components/paper-fan";
import TidalGauge from "../components/tidal-gauge";

describe("creative library contracts", () => {
  it.each(["water", "fire", "earth", "air"] as const)(
    "keeps %s decorative when WebGL is unavailable",
    (material) => {
      const ref = createRef<HTMLSpanElement>();
      const { container } = render(
        <ElementFlow
          ref={ref}
          active={false}
          material={material}
          value={Number.NaN}
        />,
      );
      expect(ref.current).toHaveAttribute("aria-hidden", "true");
      const canvas = container.querySelector("canvas");
      expect(canvas).toHaveAttribute("data-renderer", "fallback");
      expect(canvas?.previousElementSibling).toHaveStyle({
        clipPath: "inset(100% 0 0 0)",
      });
    },
  );

  it("only exposes the current view and keeps both panel nodes across reversals", () => {
    const scene = (active: boolean) => (
      <ElementTransition
        active={active}
        before={<button type="button">Before</button>}
        after={<button type="button">After</button>}
      />
    );
    const { rerender, container } = render(scene(false));
    const first = screen.getByRole("button", { name: "Before" });
    expect(container.querySelector("canvas")).toBeNull();
    rerender(scene(true));
    expect(screen.getByRole("button")).toHaveTextContent("After");
    expect(first.closest("[inert]")).not.toBeNull();
    rerender(scene(false));
    expect(screen.getByRole("button")).toBe(first);
  });
  it("preserves native input semantics when the consumer only listens", () => {
    const ref = createRef<HTMLInputElement>();
    const change = vi.fn();
    render(
      <LenticularPrint
        aria-describedby="views"
        first="/a.webp"
        second="/b.webp"
        label="Seasons"
        ref={ref}
        onValueChange={change}
        defaultValue={-4}
      />,
    );
    const input = screen.getByRole("slider", { name: "Seasons" });
    expect(input).toBe(ref.current);
    expect(input).toHaveAttribute("aria-describedby", "views");
    expect(input).toHaveValue("0");
    fireEvent.change(input, { target: { value: "82" } });
    expect(change).toHaveBeenCalledWith(82);
    expect(input).toHaveValue("82");
  });
  it("keeps a controlled print at its supplied value and limits strip count", () => {
    const change = vi.fn();
    const { container } = render(
      <LenticularPrint
        first="/a.webp"
        second="/b.webp"
        label="Layers"
        strips={1000}
        value={20}
        onValueChange={change}
      />,
    );
    const input = screen.getByRole("slider");
    fireEvent.change(input, { target: { value: "75" } });
    expect(change).toHaveBeenCalledWith(75);
    expect(input).toHaveValue("20");
    expect(container.querySelectorAll("defs rect")).toHaveLength(32);
  });
  it("provides finite readings, even for invalid progress", () => {
    render(
      <>
        <TidalGauge label="Left tank" value={Number.NaN} active={false} />
        <TidalGauge label="Right tank" value={120} active={false} />
      </>,
    );
    expect(
      screen.getByRole("progressbar", { name: "Left tank" }),
    ).toHaveAttribute("aria-valuenow", "0");
    expect(
      screen.getByRole("progressbar", { name: "Right tank" }),
    ).toHaveAttribute("aria-valuenow", "100");
  });
  it("labels the whole photo collection once", () => {
    render(<PaperFan images={["/a.webp", "/a.webp"]} label="Trip" />);
    expect(screen.getAllByRole("img", { name: "Trip" })).toHaveLength(1);
  });
});
