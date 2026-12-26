import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "../../../test-utils/render";
import SwapPanel, { type SwapToken } from "../index";

const from: SwapToken = { name: "Ether", symbol: "ETH" };
const to: SwapToken = { name: "USD Coin", symbol: "USDC" };

describe("SwapPanel", () => {
  it("only offers token changes when a picker is connected", () => {
    const props = {
      amount: "1",
      from,
      onAmountChange: vi.fn(),
      onFlip: vi.fn(),
      onSubmit: vi.fn(),
      to,
    };
    const { rerender } = render(<SwapPanel {...props} status="idle" />);
    expect(screen.getByText("ETH")).toBeVisible();
    expect(screen.getByText("USDC")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Change .* token/ }),
    ).toBeNull();

    const onSelectToken = vi.fn();
    rerender(
      <SwapPanel {...props} onSelectToken={onSelectToken} status="idle" />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Change pay token/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Change receive token/ }),
    );
    expect(onSelectToken.mock.calls).toEqual([["from"], ["to"]]);
  });

  it("renders without throwing in the idle status", () => {
    const { container } = render(
      <SwapPanel
        amount="1"
        from={from}
        onAmountChange={vi.fn()}
        onFlip={vi.fn()}
        onSubmit={vi.fn()}
        status="idle"
        to={to}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("renders in the error status", () => {
    const { container } = render(
      <SwapPanel
        amount="1"
        error="Swap failed"
        from={from}
        onAmountChange={vi.fn()}
        onFlip={vi.fn()}
        onSubmit={vi.fn()}
        status="error"
        to={to}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("renders in the submitting status", () => {
    const { container } = render(
      <SwapPanel
        amount="1"
        from={from}
        onAmountChange={vi.fn()}
        onFlip={vi.fn()}
        onSubmit={vi.fn()}
        status="submitting"
        to={to}
      />,
    );
    expect(container).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <SwapPanel
        amount="1"
        from={from}
        onAmountChange={vi.fn()}
        onFlip={vi.fn()}
        onSubmit={vi.fn()}
        status="idle"
        to={to}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
