import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import TypewriterText from "../index";

describe("TypewriterText", () => {
  it("exposes the complete phrase while the visual text is still typing", () => {
    const { container, rerender } = render(
      <TypewriterText loop>Hello World</TypewriterText>,
    );
    expect(container.querySelector(".sr-only")).toHaveTextContent(
      "Hello World",
    );
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(
      /^H$/,
    );
    rerender(<TypewriterText loop>New message</TypewriterText>);
    expect(container.querySelector(".sr-only")).toHaveTextContent(
      "New message",
    );
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(
      /^N$/,
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<TypewriterText>Hello World</TypewriterText>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
