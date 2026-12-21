import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import HolographicFoil, { HOLO_PRESETS } from "../index";

describe("HolographicFoil", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <HolographicFoil>Card content</HolographicFoil>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(
      <HolographicFoil>Card content</HolographicFoil>,
    );
    expect(container).toBeInTheDocument();
  });

  it("renders with a different foil pattern", () => {
    const { container } = render(
      <HolographicFoil pattern="gold" tilt={false}>
        Gold card
      </HolographicFoil>,
    );
    expect(container).toBeInTheDocument();
  });

  it("can turn the front image over and back without two active faces", () => {
    const { getByRole, getByAltText } = render(
      <HolographicFoil
        alt="Practice card"
        image="/front.webp"
        backImage="/back.webp"
      />,
    );
    expect(getByAltText("Back of Practice card").parentElement).toHaveAttribute(
      "inert",
    );
    fireEvent.click(getByRole("button", { name: "Show back of card" }));
    expect(
      getByAltText("Practice card").parentElement?.parentElement,
    ).toHaveAttribute("inert");
    expect(
      getByAltText("Back of Practice card").parentElement,
    ).not.toHaveAttribute("inert");
    fireEvent.click(getByRole("button", { name: "Show front of card" }));
    expect(getByAltText("Back of Practice card").parentElement).toHaveAttribute(
      "inert",
    );
  });

  it.each(HOLO_PRESETS)("supplies a print for %s", (preset) => {
    const { container } = render(
      <HolographicFoil preset={preset} image="/card.webp" />,
    );
    expect(
      container.querySelector('[data-foil-layer="print"]'),
    ).toBeInTheDocument();
  });

  it("removes the foil and edge layers at zero intensity", () => {
    const { container } = render(
      <HolographicFoil image="/card.webp" intensity={0} />,
    );
    expect(
      container.querySelector("[data-foil-layer]"),
    ).not.toBeInTheDocument();
  });

  it("does not paint an edge with a zero-width frame", () => {
    const { container } = render(
      <HolographicFoil image="/card.webp" frame={0} />,
    );
    expect(
      container.querySelector('[data-foil-layer="print"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-foil-layer="edge"]'),
    ).not.toBeInTheDocument();
  });
});
