import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import SiriOrb, { SiriOrbSurface } from "../index";

describe("SiriOrb", () => {
  it("renders without throwing", () => {
    const { container } = render(<SiriOrb />);
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<SiriOrb />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("clips the filtered disc separately from the glow and supports relative sizes", () => {
    const { container } = render(<SiriOrbSurface size="100%" />);
    const clip = container.querySelector("[data-siri-orb-clip]");
    expect(clip?.querySelector(".siri-orb")).not.toBeNull();
    expect(clip?.previousElementSibling).not.toBeNull();
    expect(container.innerHTML).not.toContain("NaN");
  });
});
