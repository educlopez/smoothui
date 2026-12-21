import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render, screen, within } from "../../../test-utils/render";
import { formatCurrency, REVENUE_SERIES, VIEWER } from "../dashboard-data";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

const mrrSection = () => screen.getByRole("region", { name: "MRR" });

const seriesById = Object.fromEntries(
  REVENUE_SERIES.map((series) => [series.id, series]),
);

describe("DashboardTemplate overview", () => {
  it("greets the viewer and shows the 12-month figures by default", () => {
    render(<DashboardTemplate />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeInTheDocument();
    const [firstName] = VIEWER.name.split(" ");
    expect(
      screen.getByText(
        `Welcome back, ${firstName}. Here is how SmoothUI is doing.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("main", { name: "Overview" })).toBeInTheDocument();

    const section = mrrSection();
    expect(within(section).getByText("$48,290")).toBeInTheDocument();
    expect(
      within(section).getByText("Over the last 12 months"),
    ).toBeInTheDocument();
    const change = (seriesById["12m"].change * 100).toFixed(1);
    expect(within(section).getAllByText(`${change}%`)[0]).toBeInTheDocument();
    expect(
      within(section).getByRole("group", {
        name: "Monthly recurring revenue, last 12 months",
      }),
    ).toBeInTheDocument();
    expect(
      within(section).getByText("Revenue rose over the last 12 months."),
    ).toBeInTheDocument();
  });

  it("changes the range label, change figure and chart when the range toggles", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    const group = screen.getByRole("group", { name: "Revenue range" });

    for (const id of ["30d", "7d", "24h", "12m"] as const) {
      const series = seriesById[id];
      await user.click(
        within(group).getByRole("button", { name: series.label }),
      );
      const section = mrrSection();
      expect(
        within(section).getByText(`Over the last ${series.label}`),
      ).toBeInTheDocument();
      expect(
        within(section).getByText(
          formatCurrency(series.points.at(-1)?.value ?? 0),
        ),
      ).toBeInTheDocument();
      const change = (Math.abs(series.change) * 100).toFixed(1);
      expect(within(section).getAllByText(`${change}%`)[0]).toBeInTheDocument();
      expect(
        within(section).getByRole("group", {
          name: `Monthly recurring revenue, last ${series.label}`,
        }),
      ).toBeInTheDocument();
    }

    // Clicking the active range again keeps it selected.
    await user.click(within(group).getByRole("button", { name: "12 months" }));
    expect(
      within(mrrSection()).getByText("Over the last 12 months"),
    ).toBeInTheDocument();
  });

  it("fires the header actions as toasts", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    await user.click(
      screen.getByRole("button", { name: /Jan 1 – Dec 19, 2026/ }),
    );
    expect(await screen.findByText("Pick a custom range")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(
      await screen.findByText("12 months of revenue, as CSV."),
    ).toBeInTheDocument();
  });

  it("lists plan mix, activity and top customers", () => {
    render(<DashboardTemplate />);
    const mix = screen.getByRole("region", { name: "Plan mix" });
    expect(within(mix).getByText("712 accounts")).toBeInTheDocument();
    expect(within(mix).getByText("47%")).toBeInTheDocument();

    const activity = screen.getByRole("region", { name: "Recent activity" });
    expect(within(activity).getByText("4 min ago")).toBeInTheDocument();
    expect(within(activity).getByText("6 h ago")).toBeInTheDocument();

    const top = screen.getByRole("region", { name: "Top customers" });
    expect(within(top).getAllByRole("listitem")).toHaveLength(7);
  });

  it("navigates from the action cards and the top customers link", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);

    await user.click(screen.getByRole("button", { name: /Add a customer/ }));
    expect(onScreenChange).toHaveBeenLastCalledWith("customers");
    expect(
      screen.getByRole("heading", { level: 1, name: "Customers" }),
    ).toBeInTheDocument();
  });

  it("navigates to settings from Invite your team and to customers from View all", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    const { rerender } = render(
      <DashboardTemplate onScreenChange={onScreenChange} screen="overview" />,
    );
    await user.click(screen.getByRole("button", { name: /Invite your team/ }));
    expect(onScreenChange).toHaveBeenLastCalledWith("settings");
    // Controlled: the screen stays until the parent changes it.
    expect(
      screen.getByRole("heading", { level: 1, name: "Overview" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "View all" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("customers");

    rerender(
      <DashboardTemplate onScreenChange={onScreenChange} screen="settings" />,
    );
    expect(
      screen.getByRole("heading", { name: "Settings" }),
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<DashboardTemplate />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
