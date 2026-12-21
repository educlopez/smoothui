import { expect, test } from "@playwright/test";

test("Perspective Text stays readable when switching motion preference", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/perspective-text-3d");
  const content = page.getByText("Depth on every line", { exact: true });
  const plane = page.locator('[style*="preserve-3d"]');
  await expect(content).toBeVisible();
  await expect(plane).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(plane).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(plane).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Orbital Image Wheel fits 320px and accepts keyboard input", async ({
  page,
}) => {
  await page.setViewportSize({ height: 720, width: 320 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/orbital-image-wheel");
  const wheel = page.getByRole("application", { name: "Orbital image wheel" });
  const active = wheel.locator('[aria-current="true"]');
  await expect(active).toHaveCount(1);
  const oldName = await active.getAttribute("aria-label");
  await active.press("ArrowRight");
  await expect(active).not.toHaveAttribute("aria-label", oldName ?? "");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test.describe("Wallet Card in a Spanish browser", () => {
  test.use({ locale: "es-ES", reducedMotion: "reduce" });

  test("hydrates a stable currency value and hides it on demand", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/preview/wallet-card");
    const selected = page.getByRole("option", { selected: true });
    await expect(selected.getByText("$4,820.42", { exact: true })).toHaveCount(
      1,
    );
    await page.getByRole("button", { name: "Hide balance" }).press("Enter");
    await expect(
      selected.getByText("Balance hidden", { exact: true }),
    ).toHaveCount(1);
    await expect(selected.getByText("$4,820.42", { exact: true })).toHaveCount(
      0,
    );
    expect(errors).toEqual([]);
  });
});
