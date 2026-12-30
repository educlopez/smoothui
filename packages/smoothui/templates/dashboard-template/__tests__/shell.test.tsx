import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "../../../test-utils/render";
import { VIEWER } from "../dashboard-data";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

const desktopSidebar = () =>
  screen.getAllByRole("complementary", { name: "Sidebar" })[0];

const navButton = (label: string) =>
  within(desktopSidebar()).getByRole("button", { name: label });

beforeAll(() => {
  // jsdom has no scrolling: the shell scrolls each new screen to its top and
  // cmdk scrolls the active option into view.
  Element.prototype.scrollTo ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(() => {
  document.documentElement.classList.remove("dark");
});

describe("DashboardTemplate shell navigation", () => {
  it("moves between every screen from the sidebar and marks the current one", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);

    expect(navButton("Overview")).toHaveAttribute("aria-current", "page");

    await user.click(navButton("Customers"));
    expect(onScreenChange).toHaveBeenLastCalledWith("customers");
    expect(screen.getByRole("main", { name: "Customers" })).toBeInTheDocument();
    expect(navButton("Customers")).toHaveAttribute("aria-current", "page");
    expect(navButton("Overview")).not.toHaveAttribute("aria-current");

    await user.click(navButton("Profile"));
    expect(screen.getByRole("main", { name: "Profile" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: VIEWER.name }),
    ).toBeInTheDocument();

    await user.click(navButton("Settings"));
    expect(screen.getByRole("main", { name: "Settings" })).toBeInTheDocument();

    await user.click(navButton("Overview"));
    expect(screen.getByRole("main", { name: "Overview" })).toBeInTheDocument();
  });

  it("collapses and expands the desktop sidebar", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    const sidebar = desktopSidebar();

    await user.click(
      within(sidebar).getByRole("button", { name: "Collapse sidebar" }),
    );
    expect(within(sidebar).queryByText("Workspace")).not.toBeInTheDocument();
    // The palette stays reachable by pointer from the rail.
    expect(
      within(sidebar).getByRole("button", { name: "Search" }),
    ).toBeInTheDocument();
    expect(
      within(sidebar).queryByText("Revenue forecasts"),
    ).not.toBeInTheDocument();

    await user.click(
      within(sidebar).getByRole("button", { name: "Expand sidebar" }),
    );
    expect(within(sidebar).getByText("Workspace")).toBeInTheDocument();
  });

  it("dismisses the announcement and opens the support and news toasts", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    const sidebar = desktopSidebar();

    await user.click(within(sidebar).getByRole("button", { name: "Support" }));
    expect(await screen.findByText("Support is online")).toBeInTheDocument();

    await user.click(
      within(sidebar).getByRole("button", { name: "What's new?" }),
    );
    expect(
      await screen.findByText("Open Overview and pick a 12-month range."),
    ).toBeInTheDocument();

    await user.click(
      within(sidebar).getByRole("button", { name: "Dismiss announcement" }),
    );
    expect(
      within(sidebar).queryByText("Revenue forecasts"),
    ).not.toBeInTheDocument();
  });

  it("dismisses the announcement with the Dismiss link too", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    const sidebar = desktopSidebar();
    await user.click(within(sidebar).getByRole("button", { name: "Dismiss" }));
    expect(
      within(sidebar).queryByText("Revenue forecasts"),
    ).not.toBeInTheDocument();
  });

  it("uses the account menu for profile, settings, theme and sign out", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);
    const openMenu = async () => {
      await user.click(
        within(desktopSidebar()).getByRole("button", {
          name: `Account menu for ${VIEWER.name}`,
        }),
      );
    };

    await openMenu();
    await user.click(
      await screen.findByRole("menuitem", { name: "View profile" }),
    );
    expect(onScreenChange).toHaveBeenLastCalledWith("profile");

    await openMenu();
    await user.click(
      await screen.findByRole("menuitem", { name: "Account settings" }),
    );
    expect(onScreenChange).toHaveBeenLastCalledWith("settings");

    await openMenu();
    await user.click(
      await screen.findByRole("menuitem", { name: "Dark mode" }),
    );
    expect(document.documentElement).toHaveClass("dark");

    await openMenu();
    await user.click(
      await screen.findByRole("menuitem", { name: "Light mode" }),
    );
    expect(document.documentElement).not.toHaveClass("dark");

    await openMenu();
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
    expect(
      await screen.findByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });

  it("starts in dark mode when the document already is", () => {
    document.documentElement.classList.add("dark");
    render(<DashboardTemplate />);
    expect(document.documentElement).toHaveClass("dark");
  });
});

describe("DashboardTemplate command palette", () => {
  it("opens from the search button and jumps to a screen", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);

    await user.click(
      within(desktopSidebar()).getByRole("button", { name: /Search/ }),
    );
    const palette = await screen.findByRole("dialog", {
      name: "Search SmoothUI",
    });
    await user.click(
      within(palette).getByRole("option", { name: "Customers" }),
    );
    expect(onScreenChange).toHaveBeenLastCalledWith("customers");
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Search SmoothUI" }),
      ).not.toBeInTheDocument();
    });
  });

  it("toggles with Cmd+K and Ctrl+K and ignores plain K", async () => {
    render(<DashboardTemplate />);

    fireEvent.keyDown(window, { key: "k" });
    expect(
      screen.queryByRole("dialog", { name: "Search SmoothUI" }),
    ).not.toBeInTheDocument();

    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    expect(
      await screen.findByRole("dialog", { name: "Search SmoothUI" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "K", metaKey: true });
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Search SmoothUI" }),
      ).not.toBeInTheDocument();
    });
  });

  it("filters, toggles the theme and signs out", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);

    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    let palette = await screen.findByRole("dialog", {
      name: "Search SmoothUI",
    });
    await user.type(within(palette).getByRole("combobox"), "zzzz");
    expect(
      within(palette).getByText("Nothing matches that."),
    ).toBeInTheDocument();
    await user.clear(within(palette).getByRole("combobox"));

    await user.click(
      within(palette).getByRole("option", { name: "Switch to dark mode" }),
    );
    expect(document.documentElement).toHaveClass("dark");

    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    palette = await screen.findByRole("dialog", { name: "Search SmoothUI" });
    expect(
      within(palette).getByRole("option", { name: "Switch to light mode" }),
    ).toBeInTheDocument();
    await user.click(within(palette).getByRole("option", { name: "Sign out" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
  });
});

describe("DashboardTemplate mobile drawer", () => {
  it("opens as a modal, moves focus in, and closes on Escape with focus restored", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    const opener = screen.getByRole("button", { name: "Open navigation" });

    await user.click(opener);
    const drawer = screen.getByRole("dialog", { name: "Navigation" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(drawer).toContainElement(document.activeElement as HTMLElement);
    // Focus lands on the current page's link, not the close button.
    expect(document.activeElement).toHaveAttribute("aria-current", "page");

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Navigation" }),
    ).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("closes from its close button, the scrim and after navigating", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(<DashboardTemplate onScreenChange={onScreenChange} />);
    const opener = screen.getByRole("button", { name: "Open navigation" });

    await user.click(opener);
    let drawer = screen.getByRole("dialog", { name: "Navigation" });
    await user.click(
      within(drawer).getByRole("button", { name: "Close navigation" }),
    );
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();

    await user.click(opener);
    // The scrim is the other "Close navigation" button, outside the panel.
    const scrim = screen
      .getAllByRole("button", { name: "Close navigation" })
      .find((button) => !screen.getByRole("dialog").contains(button));
    if (!scrim) {
      throw new Error("scrim not found");
    }
    fireEvent.click(scrim);
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();

    await user.click(opener);
    drawer = screen.getByRole("dialog", { name: "Navigation" });
    await user.click(within(drawer).getByRole("button", { name: "Profile" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("profile");
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();
  });

  it("opens the palette from the phone search button", async () => {
    const user = userEvent.setup();
    render(<DashboardTemplate />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(
      await screen.findByRole("dialog", { name: "Search SmoothUI" }),
    ).toBeInTheDocument();
  });
});
