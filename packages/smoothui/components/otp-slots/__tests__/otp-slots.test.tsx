import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import OtpSlots from "../index";

describe("OtpSlots", () => {
  it("renders one visual slot for each allowed digit", () => {
    const { container, getByRole } = render(<OtpSlots maxLength={4} />);
    expect(
      container.querySelectorAll('[data-slot="input-otp-slot"]'),
    ).toHaveLength(4);
    expect(getByRole("textbox")).toHaveAttribute("maxlength", "4");
  });
  it("has no accessibility violations", async () => {
    const { container } = render(<OtpSlots />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("renders without throwing", () => {
    const { container } = render(<OtpSlots />);
    expect(container).toBeInTheDocument();
  });
});
