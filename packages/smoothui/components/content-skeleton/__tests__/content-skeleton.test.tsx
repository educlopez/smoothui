import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import ContentSkeleton from "../index";

describe("ContentSkeleton", () => {
  it("keeps content mounted and inert during a loading cycle", () => {
    const { container, rerender } = render(
      <ContentSkeleton loading={false}>
        <input aria-label="Draft" defaultValue="Saved" />
      </ContentSkeleton>,
    );
    const input = container.querySelector("input");
    rerender(
      <ContentSkeleton loading>
        <input aria-label="Draft" defaultValue="Saved" />
      </ContentSkeleton>,
    );
    expect(input?.closest("[inert]")).not.toBeNull();
    rerender(
      <ContentSkeleton loading={false}>
        <input aria-label="Draft" defaultValue="Saved" />
      </ContentSkeleton>,
    );
    expect(container.querySelector("input")).toBe(input);
    expect(input?.closest("[inert]")).toBeNull();
    expect(input).toHaveValue("Saved");
  });

  it("renders without throwing", () => {
    const { container } = render(<ContentSkeleton />);
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<ContentSkeleton />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
