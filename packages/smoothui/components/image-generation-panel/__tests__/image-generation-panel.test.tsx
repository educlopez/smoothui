import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import ImageGenerationPanel, { type ImageGenerationImage } from "../index";

const images: ImageGenerationImage[] = [
  { alt: "A lighthouse at dusk", id: "image-1", src: "/images/one.jpg" },
];

describe("ImageGenerationPanel", () => {
  it("announces the configured image count in progress and on completion", () => {
    const view = render(
      <ImageGenerationPanel count={1} progress={0.43} status="generating" />,
    );
    expect(view.getByRole("status")).toHaveTextContent(
      "Generating 1 image, 43 percent.",
    );
    view.rerender(<ImageGenerationPanel count={1} status="done" />);
    expect(view.getByRole("status")).toHaveTextContent("1 image ready.");
    view.rerender(<ImageGenerationPanel count={2} status="done" />);
    expect(view.getByRole("status")).toHaveTextContent("2 images ready.");
    view.rerender(<ImageGenerationPanel error="Try again" status="error" />);
    expect(view.getByRole("alert")).toHaveTextContent("Try again");
    expect(view.getByRole("status")).toBeEmptyDOMElement();
  });

  it("renders without throwing", () => {
    const { container } = render(<ImageGenerationPanel />);
    expect(container).toBeInTheDocument();
  });

  it("renders minimal chrome with images and progress without throwing", () => {
    const { container } = render(
      <ImageGenerationPanel
        chrome="minimal"
        images={images}
        progress={0.5}
        status="generating"
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<ImageGenerationPanel />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
