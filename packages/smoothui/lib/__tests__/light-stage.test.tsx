import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import AsciiRender from "../../components/ascii-render";
import ChromaVault from "../../components/chroma-vault";
import DitherImage from "../../components/dither-image";
import EmberCoast from "../../components/ember-coast";
import GlyphBloom from "../../components/glyph-bloom";
import PorcelainHills from "../../components/porcelain-hills";
import RefractedCompare from "../../components/refracted-compare";
import WindowLight from "../../components/window-light";
import { render } from "../../test-utils/render";

describe("Light stage without WebGL2", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it("keeps the original photos accessible when print rendering fails", () => {
    const view = render(
      <>
        <AsciiRender
          phosphor
          revealed
          alt="Forest"
          source={{ src: "/forest.webp", type: "image" }}
        />
        <DitherImage algorithm="screen" alt="Canyon" src="/canyon.webp" />
      </>,
    );
    expect(view.getByRole("img", { name: "Forest" })).toBeVisible();
    expect(view.getByRole("img", { name: "Canyon" })).toBeVisible();
  });
  for (const Component of [
    ChromaVault,
    EmberCoast,
    PorcelainHills,
    WindowLight,
  ]) {
    it(`${Component.name} leaves its foreground and native attributes accessible`, async () => {
      const { container, getByRole } = render(
        <Component data-stage="surface" className="rounded-xl">
          <button type="button">Open</button>
        </Component>,
      );
      expect(container.querySelector("[data-stage=surface]")).toHaveClass(
        "rounded-xl",
      );
      expect(getByRole("button", { name: "Open" })).toBeVisible();
      expect(container.querySelector("canvas")?.parentElement).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  }
  it("keeps a labelled still when toggling a print", () => {
    const view = render(
      <GlyphBloom alt="Surf" src="/surf.webp" printed={false} />,
    );
    const image = view.getByRole("img", { name: "Surf" });
    view.rerender(<GlyphBloom alt="Surf" src="/surf.webp" printed />);
    expect(image).toHaveClass("grayscale");
    expect(view.getByRole("img", { name: "Surf" })).toBe(image);
  });
  it("clamps both ends of a comparison without hiding the two sources", () => {
    const pair = {
      description: "The coastline at dawn and dusk",
      first: "/a.webp",
      second: "/b.webp",
    };
    const view = render(<RefractedCompare {...pair} position={-1} />);
    expect(view.getByText(pair.description)).toBeInTheDocument();
    const images = view.container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[1].style.clipPath).toBe("inset(0 100% 0 0)");
    view.rerender(<RefractedCompare {...pair} position={2} />);
    expect(images[1].style.clipPath).toBe("inset(0 0% 0 0)");
  });
});
