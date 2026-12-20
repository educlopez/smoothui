import { expect, test } from "@playwright/test";

const RECIPE = "/docs/guides/ai-approval-flow";
const FILE = "/r/ai-approval-flow.json";
const IDREF_SEPARATOR = /\s+/;

test("the approval recipe is installable and the keyboard can reject and retry", async ({
  page,
  request,
}) => {
  const registry = await request.get(FILE);
  expect(registry.ok()).toBe(true);
  const item = await registry.json();
  expect(item.name).toBe("ai-approval-flow");
  expect(item.files[0].target).toBe(
    "components/smoothui/ai-approval-flow/index.tsx",
  );
  expect(item.files[0].content).not.toContain("@repo/");
  expect(item.registryDependencies).toEqual(
    expect.arrayContaining([
      "https://smoothui.dev/r/ai-approval.json",
      "https://smoothui.dev/r/ai-diff.json",
    ]),
  );

  await page.setViewportSize({ height: 810, width: 375 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(RECIPE);
  const prompt = page.getByRole("textbox", { name: "Draft prompt" });
  await prompt.fill("Update the dashboard announcement.");
  await prompt.press("Enter");
  await expect(
    page.getByText("The new dashboard is ready to preview."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Reject" }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Edit rejected" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(prompt).toBeFocused();
  await prompt.press("Enter");
  await page.getByRole("button", { name: "Approve" }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Edit approved" }),
  ).toBeFocused();
});

test("the comparison toggles both examples with one control", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/blog/best-react-animation-libraries");
  const button = page.getByRole("button", {
    name: "Show notification settings",
  });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  const ids =
    (await button.getAttribute("aria-controls"))?.split(IDREF_SEPARATOR) ?? [];
  expect(new Set(ids).size).toBe(2);
  const panels = ids.map((id) => page.locator(`[id=${JSON.stringify(id)}]`));
  for (const panel of panels) {
    await expect(panel).toHaveText(
      "Send a weekly summary to workspace members.",
    );
    await expect(panel).toHaveAttribute("aria-hidden", "true");
  }
  await button.click();
  const hide = page.getByRole("button", { name: "Hide notification settings" });
  await expect(hide).toHaveAttribute("aria-expanded", "true");
  for (const panel of panels) {
    await expect(panel).toHaveAttribute("aria-hidden", "false");
  }
  await hide.click();
  for (const panel of panels) {
    await expect(panel).toHaveAttribute("aria-hidden", "true");
  }
});

test("the upload illustration switches to indeterminate and finishes", async ({
  page,
}) => {
  await page.goto("/docs/primitives/progress");
  await page.getByRole("button", { name: "Simulate upload" }).click();
  await expect(
    page.getByRole("progressbar", { name: "Upload progress" }),
  ).toHaveAttribute("aria-valuenow");
  const processing = page.getByRole("progressbar", { name: "Processing file" });
  await expect(processing).toBeVisible();
  await expect(processing).not.toHaveAttribute("aria-valuenow");
  await expect(
    page.getByText("Upload complete.", { exact: true }),
  ).toBeVisible();
});

test("the OTP example supports paste, error and resend", async ({
  context,
  page,
}) => {
  await page.goto("/docs/components/otp-slots");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const input = page.getByRole("textbox", { name: "Verification code" });
  await input.pressSequentially("654321");
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(
    page.getByText("That code is incorrect. Try again or resend it."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resend code" }).click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await page.evaluate(() => navigator.clipboard.writeText("123456"));
  await input.press("ControlOrMeta+V");
  await expect(input).toHaveValue("123456");
  await page.getByRole("button", { name: "Verify code" }).click();
  await expect(page.getByText("Code verified.", { exact: true })).toBeVisible();
});
