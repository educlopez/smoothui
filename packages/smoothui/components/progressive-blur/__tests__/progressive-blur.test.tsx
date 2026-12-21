import { fireEvent } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import ProgressiveBlur from "../index";

describe("ProgressiveBlur", () => {
  it("renders without throwing", () => {
    const { container } = render(
      <ProgressiveBlur>
        <p>Content above the blur</p>
      </ProgressiveBlur>,
    );
    expect(container).toBeInTheDocument();
  });

  it("renders a radial direction without throwing", () => {
    const { container } = render(
      <ProgressiveBlur direction="radial" layers={4} />,
    );
    expect(container).toBeInTheDocument();
  });

  it("removes the blur when the viewport reaches that edge", () => {
    const scroll = createRef<HTMLElement>();
    const viewport = document.createElement("section");
    scroll.current = viewport;
    Object.defineProperties(viewport, {
      clientHeight: { value: 100 },
      scrollHeight: { value: 400 },
    });
    const { container } = render(
      <ProgressiveBlur direction="auto" scrollRef={scroll} />,
    );
    const active = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>("[data-progressive-blur-edge]"),
        (edge) => edge.dataset.progressiveBlurEdge,
      );
    expect(active()).toEqual(["bottom"]);
    viewport.scrollTop = 90;
    fireEvent.scroll(viewport);
    expect(active()).toEqual(["top", "bottom"]);
    viewport.scrollTop = 300;
    fireEvent.scroll(viewport);
    expect(active()).toEqual(["top"]);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <ProgressiveBlur>
        <p>Content above the blur</p>
      </ProgressiveBlur>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
