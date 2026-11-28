import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`compact installer copy at ${width}`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ height: 900, width });
    await page.emulateMedia({
      colorScheme: width === 1440 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    await page.goto("/docs/components/number-flow");
    const installer = page
      .getByRole("group", { name: "Install CLI" })
      .locator("../..");
    await installer
      .getByRole("button", { exact: true, name: "SmoothUI CLI" })
      .click();
    const copy = installer.getByRole("button", {
      name: "Copy install command",
    });
    const feedback = copy.locator("[aria-live]");
    await copy.focus();
    await expect(copy).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(feedback).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx smoothui-cli add number-flow"
    );
    await expect(copy).toBeVisible();
    await installer
      .getByRole("button", { exact: true, name: "shadcn CLI" })
      .click();
    await installer
      .getByRole("combobox", { name: "Package manager" })
      .selectOption("pnpm");
    await copy.click();
    await expect(feedback).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "pnpm dlx shadcn add @smoothui/number-flow"
    );
    const command = installer.getByRole("region", { name: "Install command" });
    await expect(command.locator("code")).toHaveText(
      "pnpm dlx shadcn add @smoothui/number-flow"
    );
    await expect(command.locator("pre")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)"
    );
    await installer.screenshot({
      path: `/tmp/smoothui-installer-copy-${width}.png`,
    });
    await expect(copy).toHaveCount(1);
  });
}
