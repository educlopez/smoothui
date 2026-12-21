import { expect, test } from "@playwright/test";

const APPS = /Apps/;

test("Sector Scan counts upward and removes only cache space", async ({
  page,
}) => {
  await page.goto("/preview/sector-scan?embed=1");

  const panel = page.getByRole("region", { name: "Storage breakdown" });
  const band = panel.locator('[data-liquid-band="apps"]');
  const total = panel.locator("[data-sector-total]");
  await expect(total).toHaveText("357.8 GB");
  const meter = panel.locator("[data-sector-meter]");
  await meter.hover({ position: { x: 30, y: 30 } });
  await expect(meter).toHaveAttribute("data-sector-focus", "apps");

  await panel.getByRole("button", { exact: true, name: "Scan" }).click();
  await expect(panel).toHaveAttribute("data-sector-state", "scanning");
  await expect(total).not.toHaveText("357.8 GB");
  const early = await band.getAttribute("d");
  expect(early).toBeTruthy();
  await expect(band).not.toHaveAttribute("d", early ?? "");
  await expect(panel).toHaveAttribute("data-sector-state", "ready");
  await expect(total).toHaveText("357.8 GB");

  await panel.getByRole("button", { name: "Clear caches" }).click();
  await expect(panel).toHaveAttribute("data-sector-state", "clearing");
  await expect(panel).toHaveAttribute("data-sector-state", "ready");
  await expect(total).toHaveText("300.2 GB");
  await expect(
    panel.getByRole("button", { name: "Clear caches" }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(panel.getByRole("button", { name: APPS })).toContainText(
    "78.9 GB",
  );
  await page.getByRole("button", { exact: true, name: "Options" }).click();
  await page.getByRole("button", { name: "Show pixels" }).click();
  await expect(panel.locator("[data-sector-field]")).toBeVisible();
});

test("Cinder Card reveals a photo then paints source-coloured dust", async ({
  page,
}) => {
  await page.goto("/preview/cinder-card?embed=1");

  const card = page.locator("[data-cinder-state]");
  await expect(card).toHaveAttribute("data-cinder-state", "loading");
  await expect(
    page.getByRole("progressbar", { name: "Image progress" }),
  ).toBeVisible();
  const remove = page.getByRole("button", { name: "Delete image" });
  await expect(remove).toBeAttached();
  const image = card.getByRole("img");
  await expect(image).toHaveJSProperty("complete", true);
  const surface = card.locator("[data-cinder-surface]");
  const flat = await surface.evaluate(
    (node) => getComputedStyle(node).transform,
  );
  await card.hover({ position: { x: 28, y: 60 } });
  await expect
    .poll(() => surface.evaluate((node) => getComputedStyle(node).transform))
    .not.toBe(flat);

  await remove.press("Enter");
  await expect(card).toHaveAttribute("data-cinder-state", "dust");
  const count = await card
    .locator("[data-dust-field]")
    .evaluate((canvas: HTMLCanvasElement) => {
      const data = canvas
        .getContext("2d")
        ?.getImageData(0, 0, canvas.width, canvas.height).data;
      if (!data) {
        return 0;
      }
      const colors = new Set<number>();
      for (let i = 0; i < data.length; i += 28) {
        if (data[i + 3] > 160) {
          colors.add(
            Math.floor(data[i] / 16) * 256 +
              Math.floor(data[i + 1] / 16) * 16 +
              Math.floor(data[i + 2] / 16),
          );
        }
      }
      return colors.size;
    });
  expect(count).toBeGreaterThan(10);
  await expect(page.getByRole("button", { name: "Options" })).toBeFocused();
});

test("the extracted Dust Away effect dissolves and restores the image", async ({
  page,
}) => {
  await page.goto("/preview/dust-away?embed=1");
  const image = page.getByRole("img", {
    name: "Fine ridges on dark golden sand dunes in raking light",
  });
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  const effect = page.locator("[data-dust-state]");
  await page.getByRole("button", { name: "Dissolve image" }).press("Enter");
  await expect(effect).toHaveAttribute("data-dust-state", "dust");
  await expect(effect).toHaveAttribute("data-dust-state", "gone");
  await page.getByRole("button", { name: "Options" }).press("Enter");
  await page.getByRole("button", { name: "Restore image" }).press("Enter");
  await expect(effect).toHaveAttribute("data-dust-state", "photo");
  await expect(image).toBeVisible();
});

test("the 375px reduced-motion demos skip both animations", async ({
  page,
}) => {
  await page.setViewportSize({ height: 720, width: 375 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/preview/sector-scan?embed=1");
  await page.getByRole("button", { name: "Clear caches" }).press("Enter");
  await expect(page.locator("[data-sector-state]")).toHaveAttribute(
    "data-sector-state",
    "ready",
  );
  await expect(page.locator("[data-sector-total]")).toHaveText("300.2 GB");
  await page.goto("/preview/cinder-card?embed=1");
  await page.getByRole("button", { name: "Delete image" }).press("Enter");
  await expect(page.locator('[data-cinder-state="dust"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Options" })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
