import { describe, expect, it } from "vitest";
import PreviewTrail from "../../components/preview-trail";
import SpectrumLink from "../../components/spectrum-link";
import { render } from "../../test-utils/render";

describe("Independently installable link effects", () => {
  it("segments graphemes without duplicating the accessible name or loading images", () => {
    const view = render(
      <SpectrumLink href="/text" detail="Text">
        Café
      </SpectrumLink>,
    );
    const link = view.getByRole("link", { name: "Café Text" });
    expect(link.getAttribute("href")).toBe("/text");
    expect(link.querySelectorAll("[data-glyph]")).toHaveLength(8);
    expect(link.querySelector("img")).toBeNull();
  });
  it("keeps image previews decorative and leaves the link text intact", () => {
    const view = render(
      <PreviewTrail href="/work" previews={["/coast.webp"]}>
        Selected work
      </PreviewTrail>,
    );
    const link = view.getByRole("link", { name: "Selected work" });
    expect(link.querySelector("[data-glyph]")).toBeNull();
    expect(link.querySelector("img")?.getAttribute("src")).toBe("/coast.webp");
    expect(view.queryByRole("img")).toBeNull();
  });
});
