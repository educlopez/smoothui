import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "../../../test-utils/render";
import { TEAM, VIEWER } from "../dashboard-data";
import DashboardTemplate from "../index";

vi.mock("motion/react", async (load) =>
  (await import("./motion-mock")).mockMotion(load),
);

const renderSettings = () => {
  const user = userEvent.setup();
  const onScreenChange = vi.fn();
  const view = render(
    <DashboardTemplate
      defaultScreen="settings"
      onScreenChange={onScreenChange}
    />,
  );
  return { onScreenChange, user, ...view };
};

const openTab = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string | RegExp,
) => {
  await user.click(screen.getByRole("tab", { name }));
  return screen.getByRole("tabpanel");
};

describe("DashboardTemplate settings: hero and details", () => {
  it("shows the viewer, shares the profile link and opens the profile", async () => {
    const { onScreenChange, user } = renderSettings();
    expect(
      screen.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(VIEWER.email)[0]).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByText("Profile link copied")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "View profile" }));
    expect(onScreenChange).toHaveBeenLastCalledWith("profile");
  });

  it("edits details: bio counter, photo actions, timezone, save and reset", async () => {
    const { user } = renderSettings();
    const panel = screen.getByRole("tabpanel");

    expect(within(panel).getByLabelText("First name")).toHaveValue(
      VIEWER.name.split(" ")[0],
    );
    const bio = within(panel).getByLabelText("Bio");
    expect(
      within(panel).getByText(`${160 - VIEWER.bio.length} characters left`),
    ).toBeInTheDocument();
    await user.clear(bio);
    await user.type(bio, "Hello");
    expect(within(panel).getByText("155 characters left")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Replace" }));
    expect(await screen.findByText("Upload a new photo")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Remove" }));
    expect(await screen.findByText("Photo removed")).toBeInTheDocument();

    await user.click(within(panel).getByRole("combobox", { name: "Timezone" }));
    await user.click(screen.getByRole("option", { name: "Tokyo (GMT+9)" }));
    expect(
      within(panel).getByRole("combobox", { name: "Timezone" }),
    ).toHaveTextContent("Tokyo (GMT+9)");

    await user.click(
      within(panel).getByRole("button", { name: "Save changes" }),
    );
    expect(await screen.findByText("Details saved")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(bio).toHaveValue(VIEWER.bio);
  });
});

describe("DashboardTemplate settings: password", () => {
  it("rejects mismatched passwords, flags short ones and accepts a match", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Password");
    const current = within(panel).getByLabelText("Current password");
    const next = within(panel).getByLabelText("New password");
    const confirm = within(panel).getByLabelText("Confirm new password");
    const hint = within(panel).getByText("Must be at least 8 characters.");

    // Too short: the field enforces a minimum and the hint stays neutral.
    expect(next).toHaveAttribute("minLength", "8");
    await user.type(next, "short");
    expect(hint).toHaveClass("text-muted-foreground");
    expect(hint).not.toHaveClass("text-green-ink");
    expect(next).toHaveAccessibleDescription("Must be at least 8 characters.");

    await user.type(next, "-but-now-long");
    expect(hint).toHaveClass("text-green-ink");

    // Mismatch.
    await user.type(current, "old-password");
    await user.type(confirm, "something-else");
    fireEvent.submit(panel.querySelector("form") as HTMLFormElement);
    const alert = within(panel).getByRole("alert");
    expect(alert).toHaveTextContent("The two new passwords don't match.");
    expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(confirm).toHaveAccessibleDescription(
      "The two new passwords don't match.",
    );

    // Match.
    await user.clear(confirm);
    await user.type(confirm, "short-but-now-long");
    fireEvent.submit(panel.querySelector("form") as HTMLFormElement);
    expect(await screen.findByText("Password updated")).toBeInTheDocument();
    expect(within(panel).queryByRole("alert")).not.toBeInTheDocument();
    expect(next).toHaveValue("");
    expect(current).toHaveValue("");
  });

  it("clears the error on cancel", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Password");
    await user.type(within(panel).getByLabelText("New password"), "abcdefgh");
    await user.type(
      within(panel).getByLabelText("Confirm new password"),
      "abcdefgX",
    );
    fireEvent.submit(panel.querySelector("form") as HTMLFormElement);
    expect(within(panel).getByRole("alert")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Cancel" }));
    expect(within(panel).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(panel).getByLabelText("New password")).toHaveValue("");
  });

  it("toggles two-factor, revokes a session and signs out everywhere", async () => {
    const { onScreenChange, user } = renderSettings();
    const panel = await openTab(user, "Password");

    const twoFactor = within(panel).getByRole("switch", {
      name: "Two-factor authentication",
    });
    expect(twoFactor).toBeChecked();
    await user.click(twoFactor);
    expect(twoFactor).not.toBeChecked();
    expect(await screen.findByText("Two-factor off")).toBeInTheDocument();
    await user.click(twoFactor);
    expect(await screen.findByText("Two-factor on")).toBeInTheDocument();

    expect(
      within(panel).getAllByRole("button", { name: "Revoke" }),
    ).toHaveLength(2);
    expect(within(panel).getByText("Active now")).toBeInTheDocument();
    await user.click(
      within(panel).getAllByRole("button", { name: "Revoke" })[0],
    );
    expect(
      await screen.findByText("Signed out of iPhone app"),
    ).toBeInTheDocument();
    expect(within(panel).queryByText("iPhone app")).not.toBeInTheDocument();
    expect(
      within(panel).getAllByRole("button", { name: "Revoke" }),
    ).toHaveLength(1);

    await user.click(
      within(panel).getByRole("button", { name: "Sign out everywhere" }),
    );
    expect(onScreenChange).toHaveBeenLastCalledWith("sign-in");
    expect(
      await screen.findByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
  });
});

describe("DashboardTemplate settings: team", () => {
  it("lists every member once, invites by email and changes a role", async () => {
    const { user } = renderSettings();
    const tab = screen.getByRole("tab", { name: /Team/ });
    expect(within(tab).getByText(String(TEAM.length))).toBeInTheDocument();

    const panel = await openTab(user, /Team/);
    const list = within(panel).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(TEAM.length);
    expect(within(list).getAllByText(VIEWER.name)).toHaveLength(1);
    expect(within(list).getByText("Owner")).toBeInTheDocument();

    await user.type(
      within(panel).getByLabelText("Invite by email"),
      "new@company.com",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Send invite" }),
    );
    expect(
      await screen.findByText(
        "new@company.com can join SmoothUI for the next 7 days.",
      ),
    ).toBeInTheDocument();
    expect(within(panel).getByLabelText("Invite by email")).toHaveValue("");

    const admin = TEAM.find((item) => item.role === "admin");
    const member = TEAM.find((item) => item.role === "member");
    if (!(admin && member)) {
      throw new Error("demo team needs an admin and a member");
    }
    const adminRole = within(panel).getByRole("combobox", {
      name: `Role for ${admin.name}`,
    });
    expect(adminRole).toHaveTextContent("Admin");
    await user.click(adminRole);
    await user.click(screen.getByRole("option", { name: "Member" }));
    expect(
      await screen.findByText(`${admin.name} is now a member`),
    ).toBeInTheDocument();
    expect(adminRole).toHaveTextContent("Member");

    await user.click(
      within(panel).getByRole("combobox", { name: `Role for ${member.name}` }),
    );
    await user.click(screen.getByRole("option", { name: "Admin" }));
    expect(
      await screen.findByText(`${member.name} is now an admin`),
    ).toBeInTheDocument();
  });
});

describe("DashboardTemplate settings: plan, notifications and workspace", () => {
  it("shows plan usage, invoices and billing actions", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Plan");

    expect(within(panel).getByText("Growth plan")).toBeInTheDocument();
    expect(within(panel).getByText("24 of 30 seats")).toBeInTheDocument();
    expect(
      within(panel).getByText("1,284 of 2,000 customers"),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("meter", { name: "Seats used" }),
    ).toHaveAttribute("aria-valuenow", "24");

    await user.click(
      within(panel).getByRole("button", { name: "Manage billing" }),
    );
    expect(
      await screen.findByText("Opening the billing portal…"),
    ).toBeInTheDocument();
    await user.click(
      within(panel).getByRole("button", { name: "Upgrade plan" }),
    );
    expect(await screen.findByText("Upgrade requested")).toBeInTheDocument();
    await user.click(
      within(panel).getByRole("button", { name: "Download INV-2041" }),
    );
    expect(
      await screen.findByText("INV-2041.pdf downloaded"),
    ).toBeInTheDocument();
  });

  it("toggles notifications and picks an urgent channel", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Notifications");

    const digest = within(panel).getByRole("switch", { name: "Weekly digest" });
    expect(digest).toBeChecked();
    await user.click(digest);
    expect(digest).not.toBeChecked();
    expect(await screen.findByText("Weekly digest off")).toBeInTheDocument();

    const planChanges = within(panel).getByRole("switch", {
      name: "Plan changes",
    });
    expect(planChanges).not.toBeChecked();
    await user.click(planChanges);
    expect(await screen.findByText("Plan changes on")).toBeInTheDocument();

    const push = within(panel).getByRole("radio", {
      name: "Email and mobile push",
    });
    expect(
      within(panel).getByRole("radio", { name: "Email only" }),
    ).toBeChecked();
    await user.click(push);
    expect(push).toBeChecked();
  });

  it("saves the workspace, changes currency and confirms deletion", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Workspace");

    expect(within(panel).getByLabelText("Workspace name")).toHaveValue(
      "SmoothUI",
    );
    await user.click(
      within(panel).getByRole("combobox", { name: "Reporting currency" }),
    );
    await user.click(screen.getByRole("option", { name: "Euro (EUR)" }));
    expect(
      within(panel).getByRole("combobox", { name: "Reporting currency" }),
    ).toHaveTextContent("Euro (EUR)");

    await user.click(
      within(panel).getByRole("button", { name: "Save changes" }),
    );
    expect(await screen.findByText("Workspace updated")).toBeInTheDocument();

    await user.click(
      within(panel).getByRole("button", { name: "Delete workspace" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "Delete SmoothUI?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Delete workspace" }),
    );
    expect(await screen.findByText("Deletion scheduled")).toBeInTheDocument();
  });

  it("keeps the workspace when the deletion is cancelled", async () => {
    const { user } = renderSettings();
    const panel = await openTab(user, "Workspace");
    await user.click(
      within(panel).getByRole("button", { name: "Delete workspace" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "Delete SmoothUI?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Keep workspace" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(screen.queryByText("Deletion scheduled")).not.toBeInTheDocument();
  });

  it("has no accessibility violations on any tab", async () => {
    const { container, user } = renderSettings();
    expect(await axe(container)).toHaveNoViolations();
    for (const name of [
      "Password",
      /Team/,
      "Plan",
      "Notifications",
      "Workspace",
    ]) {
      await openTab(user, name);
      expect(await axe(container)).toHaveNoViolations();
    }
  });
});
