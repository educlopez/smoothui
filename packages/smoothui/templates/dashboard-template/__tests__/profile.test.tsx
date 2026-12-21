import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render, screen, within } from "../../../test-utils/render";
import { VIEWER } from "../dashboard-data";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

describe("DashboardTemplate profile", () => {
  it("shows the viewer's details, stats and a year of activity", () => {
    render(<DashboardTemplate defaultScreen="profile" />);

    expect(
      screen.getByRole("heading", { level: 1, name: VIEWER.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(`${VIEWER.role} at SmoothUI`)).toBeInTheDocument();

    const about = screen.getByRole("region", { name: "About" });
    expect(within(about).getByText(VIEWER.bio)).toBeInTheDocument();
    expect(within(about).getByText(VIEWER.location)).toBeInTheDocument();
    expect(within(about).getByText("Europe/Lisbon")).toBeInTheDocument();
    expect(within(about).getByText(VIEWER.website)).toBeInTheDocument();

    expect(screen.getByText("Accounts owned")).toBeInTheDocument();
    const activeDays = Number(
      screen.getByText("Days active in 2026").nextElementSibling?.textContent,
    );
    expect(activeDays).toBeGreaterThan(200);
    expect(activeDays).toBeLessThanOrEqual(365);

    const activity = screen.getByRole("region", { name: "Activity" });
    const [firstName] = VIEWER.name.split(" ");
    expect(
      within(activity).getByText(`Days ${firstName} signed in during 2026.`),
    ).toBeInTheDocument();
    expect(
      within(activity).getByText(
        `${activeDays} active days in 2026, busier on weekdays than at weekends.`,
      ),
    ).toBeInTheDocument();
  });

  it("shares the profile and goes to settings to edit it", async () => {
    const user = userEvent.setup();
    const onScreenChange = vi.fn();
    render(
      <DashboardTemplate
        defaultScreen="profile"
        onScreenChange={onScreenChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByText("smoothui.dev/u/zara")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("settings");
    expect(screen.getByRole("main", { name: "Settings" })).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<DashboardTemplate defaultScreen="profile" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
