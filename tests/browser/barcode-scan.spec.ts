import { expect, test } from "@playwright/test";

const URL = "/preview/barcode-scan?embed=1";

test("hover tracks vertical motion and click adds only a temporary confirmation", async ({
  page,
}) => {
  await page.goto(URL);
  const target = page.getByRole("button", { name: "Scan checkout barcode" });
  const beam = target.locator("[data-scan-beam]");
  const confirmation = target.locator("[data-scan-confirmation]");
  await expect(beam).toHaveAttribute("data-visible", "false");
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("Missing barcode hit area");
  }
  const position = () =>
    beam
      .locator("[data-scan-plane]")
      .evaluate((plane) => plane.getBoundingClientRect().top);
  const upper = box.y + box.height * 0.23;
  const lower = box.y + box.height * 0.75;
  await page.mouse.move(box.x + box.width * 0.25, upper);
  await expect(beam).toHaveAttribute("data-visible", "true");
  await expect
    .poll(async () => Math.abs((await position()) - upper))
    .toBeLessThan(2);

  await page.mouse.move(box.x + box.width * 0.71, lower, { steps: 10 });
  await expect
    .poll(async () => Math.abs((await position()) - lower))
    .toBeLessThan(2);
  await expect(confirmation).toHaveCount(0);

  await page.mouse.down();
  await expect(confirmation).toHaveCount(0);
  await page.mouse.up();
  await expect(confirmation).toHaveCount(1);
  await expect(confirmation).toHaveCount(0);
  await expect(beam).toHaveAttribute("data-visible", "true");
  await expect
    .poll(async () => Math.abs((await position()) - lower))
    .toBeLessThan(2);

  await page.mouse.move(8, 8);
  await expect(beam).toHaveAttribute("data-visible", "false");
  await expect(beam).toHaveCSS("opacity", "0");
});

test.describe("touch and reduced motion", () => {
  test.use({
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { height: 720, width: 375 },
  });

  test("tap and keyboard pulse without scaling or overflowing", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(URL);
    const target = page.getByRole("button", { name: "Scan checkout barcode" });
    const confirmation = target.locator("[data-scan-confirmation]");
    await target.tap();
    await expect(confirmation).toHaveCount(1);
    await expect(confirmation.locator(":scope > span").last()).toHaveCSS(
      "transform",
      "none",
    );
    await expect(confirmation).toHaveCount(0);
    await expect(target.locator("[data-scan-beam]")).toHaveAttribute(
      "data-visible",
      "false",
    );

    await target.press("Enter");
    await expect(confirmation).toHaveCount(1);
    await expect(confirmation).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  });
});
