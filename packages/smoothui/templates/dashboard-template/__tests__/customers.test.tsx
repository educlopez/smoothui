import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render, screen, waitFor, within } from "../../../test-utils/render";
import { CUSTOMERS } from "../dashboard-data";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

const renderCustomers = () => {
  const user = userEvent.setup();
  const view = render(<DashboardTemplate defaultScreen="customers" />);
  return { user, ...view };
};

/** Company names in table order, read from the first cell after the checkbox. */
const companiesInTable = () => {
  const table = screen.getByRole("table");
  const rows = within(table).getAllByRole("row").slice(1);
  return rows.map(
    (row) =>
      within(row).getAllByRole("cell")[1].querySelector("p")?.textContent,
  );
};

const byMrrDescending = [...CUSTOMERS].sort((a, b) => b.mrr - a.mrr);

const alphabetical = (list: (string | null | undefined)[]) =>
  [...list].sort((a, b) => String(a).localeCompare(String(b)));

describe("DashboardTemplate customers", () => {
  it("lists the first page sorted by MRR, with a count and pagination", () => {
    renderCustomers();
    expect(
      screen.getByRole("heading", { level: 1, name: "Customers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("15 accounts")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(companiesInTable()).toEqual(
      byMrrDescending.slice(0, 8).map((customer) => customer.company),
    );
    expect(
      screen.getByText("Customers, sorted by mrr descending"),
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /MRR/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("pages forward and back", async () => {
    const { user } = renderCustomers();
    await user.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(companiesInTable()).toEqual(
      byMrrDescending.slice(8).map((customer) => customer.company),
    );
    await user.click(screen.getByRole("button", { name: "Go to page 1" }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("searches by name, company or email and shows an empty state", async () => {
    const { user } = renderCustomers();
    const search = screen.getByRole("searchbox", { name: "Search customers" });

    await user.type(search, "copperline");
    expect(companiesInTable()).toEqual(["Copperline"]);
    expect(screen.getByText("1 account")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Pagination" }),
    ).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, CUSTOMERS[4].email.toUpperCase());
    expect(companiesInTable()).toEqual([CUSTOMERS[4].company]);

    await user.clear(search);
    await user.type(search, "zzz-nobody");
    expect(screen.getByText("No customers match")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("0 accounts")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(search).toHaveValue("");
    expect(screen.getByText("15 accounts")).toBeInTheDocument();
  });

  it("filters by status tab and by plan", async () => {
    const { user } = renderCustomers();

    await user.click(screen.getByRole("tab", { name: "Past due" }));
    const pastDue = CUSTOMERS.filter((c) => c.status === "past-due");
    expect(
      screen.getByRole("heading", { level: 2, name: "Past due" }),
    ).toBeInTheDocument();
    expect(alphabetical(companiesInTable())).toEqual(
      alphabetical(pastDue.map((c) => c.company)),
    );

    await user.click(screen.getByRole("tab", { name: "All customers" }));
    await user.click(screen.getByRole("combobox", { name: "Filter by plan" }));
    await user.click(screen.getByRole("option", { name: "Scale" }));
    const scale = CUSTOMERS.filter((c) => c.plan === "scale");
    expect(screen.getByText(`${scale.length} accounts`)).toBeInTheDocument();
    expect(alphabetical(companiesInTable())).toEqual(
      alphabetical(scale.map((c) => c.company)),
    );
  });

  it("sorts by customer name, MRR and join date", async () => {
    const { user } = renderCustomers();
    const sortButton = (label: string) =>
      within(screen.getByRole("columnheader", { name: label })).getByRole(
        "button",
      );

    await user.click(sortButton("Customer"));
    expect(
      screen.getByRole("columnheader", { name: "Customer" }),
    ).toHaveAttribute("aria-sort", "ascending");
    const byName = [...CUSTOMERS]
      .map((c) => c.company)
      .sort((a, b) => a.localeCompare(b));
    expect(companiesInTable()).toEqual(byName.slice(0, 8));

    await user.click(sortButton("Customer"));
    expect(
      screen.getByRole("columnheader", { name: "Customer" }),
    ).toHaveAttribute("aria-sort", "descending");
    expect(companiesInTable()[0]).toBe(byName.at(-1));

    await user.click(sortButton("Joined"));
    const [newest] = [...CUSTOMERS].sort((a, b) =>
      b.joined.localeCompare(a.joined),
    );
    expect(companiesInTable()[0]).toBe(newest.company);

    await user.click(sortButton("MRR"));
    expect(screen.getByRole("columnheader", { name: "MRR" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    await user.click(sortButton("MRR"));
    expect(screen.getByRole("columnheader", { name: "MRR" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("selects rows, selects the whole page and clears the selection", async () => {
    const { user } = renderCustomers();
    const [first, second] = byMrrDescending;

    await user.click(
      screen.getByRole("checkbox", { name: `Select ${first.company}` }),
    );
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    const selectAll = screen.getByRole("checkbox", {
      name: "Select all customers on this page",
    });
    expect(selectAll).toHaveAttribute("aria-checked", "mixed");

    await user.click(
      screen.getByRole("checkbox", { name: `Select ${second.company}` }),
    );
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await user.click(
      screen.getByRole("checkbox", { name: `Select ${second.company}` }),
    );
    expect(screen.getByText("1 selected")).toBeInTheDocument();

    await user.click(selectAll);
    expect(screen.getByText("8 selected")).toBeInTheDocument();
    expect(selectAll).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("button", { name: "Export selected" }));
    expect(
      await screen.findByText("8 customers in customers.csv."),
    ).toBeInTheDocument();

    await user.click(selectAll);
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();

    await user.click(selectAll);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText("8 selected")).not.toBeInTheDocument();
  });

  it("exports the filtered list", async () => {
    const { user } = renderCustomers();
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(
      await screen.findByText("15 customers in customers.csv."),
    ).toBeInTheDocument();
  });

  it("runs row actions: copy email, send invoice and cancel", async () => {
    const { user } = renderCustomers();
    const [top] = byMrrDescending;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    await user.click(
      screen.getByRole("button", { name: `Actions for ${top.company}` }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Copy email" }),
    );
    expect(writeText).toHaveBeenCalledWith(top.email);
    expect(await screen.findByText("Email copied")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: `Actions for ${top.company}` }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Send latest invoice" }),
    );
    expect(await screen.findByText("Invoice sent")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: `Actions for ${top.company}` }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Cancel subscription" }),
    );
    expect(
      await screen.findByText("Subscription canceled"),
    ).toBeInTheDocument();

    // A canceled account bills nothing, so it drops to the bottom of the MRR sort.
    await user.click(screen.getByRole("tab", { name: "Canceled" }));
    expect(companiesInTable()).toContain(top.company);
  });

  it("adds a customer through the dialog", async () => {
    const { user } = renderCustomers();
    await user.click(screen.getByRole("button", { name: "Add customer" }));
    const dialog = await screen.findByRole("dialog", { name: "Add customer" });

    // Every text field is required, so an empty submit adds nothing.
    for (const label of ["Contact name", "Work email", "Company"]) {
      expect(within(dialog).getByLabelText(label)).toBeRequired();
    }
    expect(within(dialog).getByLabelText("Work email")).toHaveAttribute(
      "type",
      "email",
    );
    expect(within(dialog).getByLabelText("Contact name")).toBeInvalid();

    await user.type(within(dialog).getByLabelText("Contact name"), "Rui Costa");
    await user.type(
      within(dialog).getByLabelText("Work email"),
      "rui@tidewater.pt",
    );
    await user.type(within(dialog).getByLabelText("Company"), "Tidewater");
    await user.click(within(dialog).getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Scale" }));
    await user.click(
      within(dialog).getByRole("button", { name: "Add customer" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Add customer" }),
      ).not.toBeInTheDocument();
    });
    expect(
      await screen.findByText("Tidewater is on a 14-day trial."),
    ).toBeInTheDocument();
    expect(screen.getByText("16 accounts")).toBeInTheDocument();
    // New customers sort to the top by join date.
    expect(companiesInTable()[0]).toBe("Tidewater");
    expect(
      screen.getByRole("columnheader", { name: /Joined/ }),
    ).toHaveAttribute("aria-sort", "descending");
  });

  it("closes the add dialog on cancel without adding anyone", async () => {
    const { user } = renderCustomers();
    await user.click(screen.getByRole("button", { name: "Add customer" }));
    const dialog = await screen.findByRole("dialog", { name: "Add customer" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Add customer" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText("15 accounts")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderCustomers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
