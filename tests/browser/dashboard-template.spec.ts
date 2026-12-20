import { expect, test } from "@playwright/test";

const ANNOUNCEMENT_PHOTO = "Rocky alpine slopes under a mauve sky";

test("dashboard preview renders the overview and its sidebar announcement", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/blocks/preview/dashboard-template");

  const preview = page.locator("#poster-root");
  await expect(
    preview.getByRole("button", { exact: true, name: "Overview" }),
  ).toBeVisible();
  await expect(
    preview.getByText("Revenue forecasts", { exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("img", { exact: true, name: ANNOUNCEMENT_PHOTO }),
  ).toBeVisible();
});

const DASHBOARD_POSTER = /dashboard template overview/i;

test("dashboard docs load both posters and link to the live preview", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/templates/dashboard");

  await expect(
    page.getByRole("heading", { name: "Dashboard Template" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Live preview" }),
  ).toHaveAttribute("href", "/blocks/preview/dashboard-template");
  const posters = page.getByRole("img", { name: DASHBOARD_POSTER });
  await expect(posters).toHaveCount(2);
  for (const poster of await posters.all()) {
    await poster.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        poster.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
});
