import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render } from "../../../test-utils/render";
import WalletCard, { type WalletAccount, type WalletMember } from "../index";

const accounts: WalletAccount[] = [
  {
    balance: 1250.5,
    currency: "USD",
    holder: "Ada Lovelace",
    id: "checking",
    label: "Checking",
    last4: "4242",
    network: "visa",
  },
  {
    balance: 320,
    currency: "USD",
    id: "savings",
    label: "Savings",
    network: "mastercard",
  },
];

const members: WalletMember[] = [{ id: "ada", name: "Ada Lovelace" }];

describe("WalletCard", () => {
  it("keeps the expanded members and their label specific to each wallet", () => {
    const group = Array.from({ length: 5 }, (_, index) => ({
      id: String(index),
      name: `Member ${index}`,
    }));
    const { getAllByRole } = render(
      <>
        <WalletCard accounts={accounts} members={group} />
        <WalletCard accounts={accounts} members={group} />
      </>,
    );
    const [first, second] = getAllByRole("button", {
      name: "Show 1 more member",
    });
    fireEvent.click(first);
    fireEvent.click(second);
    const lists = getAllByRole("list", { name: "Additional members" });
    expect(first).toHaveAccessibleName("Hide additional members");
    expect(first).toHaveAttribute("aria-controls", lists[0].id);
    expect(second).toHaveAttribute("aria-controls", lists[1].id);
    expect(lists[0].id).not.toBe(lists[1].id);
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(first).not.toHaveAttribute("aria-controls");
    expect(second).toHaveAttribute("aria-expanded", "true");
  });

  it("renders without throwing", () => {
    const { container } = render(
      <WalletCard accounts={accounts} members={members} />,
    );
    expect(container).toBeInTheDocument();
  });

  it("renders the hidden-balance variant without throwing", () => {
    const { container } = render(<WalletCard accounts={accounts} hidden />);
    expect(container).toBeInTheDocument();
  });

  it("uses the supplied locale for the labelled balance", () => {
    const { container } = render(
      <WalletCard accounts={accounts} locale="es-ES" />,
    );
    const amount = new Intl.NumberFormat("es-ES", {
      currency: "USD",
      style: "currency",
    }).format(accounts[0].balance);
    expect(
      Array.from(container.querySelectorAll(".sr-only")).find(
        (element) => element.textContent === amount,
      ),
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <WalletCard accounts={accounts} members={members} />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
