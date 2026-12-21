import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import ImageMetadataPreview, { type ImageMetadata } from "../index";

const metadata: ImageMetadata = {
  by: "Eduardo",
  created: "2026-01-01",
  source: "Camera",
  updated: "2026-01-02",
};

describe("ImageMetadataPreview", () => {
  it("renders without throwing", () => {
    const { container } = render(
      <ImageMetadataPreview
        imageSrc="https://example.com/photo.jpg"
        metadata={metadata}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <ImageMetadataPreview
        imageSrc="https://example.com/photo.jpg"
        metadata={metadata}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("keeps the same toggle focused as the details open and close", () => {
    const { getByRole } = render(
      <ImageMetadataPreview
        imageSrc="https://example.com/photo.jpg"
        metadata={metadata}
      />,
    );
    const toggle = getByRole("button", { name: "Open Metadata Preview" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAccessibleName("Close metadata preview");
    fireEvent.keyDown(toggle, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});
