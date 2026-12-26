import { expect, test } from "@playwright/test";

const PORTRAIT =
  'img[src*="/examples/avatars/"], img[src*="/examples/people/"], img[src*="%2Fexamples%2Fpeople%2F"], img[src*="%2Fexamples%2Favatars%2F"]';

for (const width of [390, 1440]) {
  test(`generated blog and avatar media at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.goto("/blog");
    const cover = page
      .locator(
        'img[src*="/examples/gallery-art/"], img[src*="%2Fexamples%2Fgallery-art%2F"]',
      )
      .first();
    await expect(cover).toBeVisible();
    await expect(cover).toHaveJSProperty("complete", true);
    await page.screenshot({
      fullPage: true,
      path: `/tmp/smoothui-blog-generated-${width}.png`,
    });
    await page.goto("/preview/animated-avatar-group");
    const portraits = page.locator(PORTRAIT);
    await expect(portraits.first()).toBeVisible();
    expect(
      await page
        .locator(
          'img[src*="smoothui/people/"],img[src*="smoothui%2Fpeople%2F"]',
        )
        .count(),
    ).toBe(0);
    await portraits.first().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `/tmp/smoothui-avatar-group-generated-${width}.png`,
    });
  });
}

for (const demo of [
  "user-account-avatar",
  "wallet-card",
  "figma-comment",
  "inline-testimonials",
]) {
  test(`${demo} renders owned Troupe portraits`, async ({ page }) => {
    await page.goto(`/preview/${demo}`);
    const portrait = page.locator(PORTRAIT).first();
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveJSProperty("complete", true);
    expect(await page.locator('img[src*="smoothui/people/"]').count()).toBe(0);
  });
}

test("animated-list starts with decoded shared portraits", async ({ page }) => {
  await page.goto("/preview/animated-list");
  const photos = page.getByRole("list").locator("img");
  await expect(photos.first()).toBeVisible();
  await expect
    .poll(() =>
      photos.evaluateAll(
        (images) =>
          images.filter((image) => {
            if (!(image instanceof HTMLImageElement)) {
              return false;
            }
            const url = new URL(image.currentSrc, location.origin);
            return (
              image.naturalWidth > 0 &&
              new URL(
                url.searchParams.get("url") ?? url.pathname,
                location.origin,
              ).pathname.includes("/examples/people/")
            );
          }).length,
      ),
    )
    .toBeGreaterThanOrEqual(2);
});

test("social hover reveals its generated profile portrait", async ({
  page,
}) => {
  await page.goto("/preview/social-hover-card");
  await page.locator('[aria-haspopup="dialog"]').hover();
  await expect(page.locator(PORTRAIT).first()).toBeVisible();
});

for (const block of [
  "header-3",
  "team-1",
  "team-2",
  "testimonials-1",
  "testimonials-2",
  "testimonials-3",
]) {
  test(`${block} uses generated demo people`, async ({ page }) => {
    await page.goto(`/blocks/preview/${block}`);
    await expect(page.locator(PORTRAIT).first()).toBeVisible();
    expect(await page.locator('img[src*="smoothui/people/"]').count()).toBe(0);
  });
}

for (const width of [390, 1440]) {
  for (const demo of ["phototab", "apple-invites", "expandable-cards"]) {
    test(`${demo} semantic images at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ height: 1000, width });
      await page.goto(`/preview/${demo}`);
      const images = page.locator('img[src*="/examples/gallery-art/"]');
      await expect(images.first()).toBeVisible();
      await expect(images.first()).toHaveJSProperty("complete", true);
      if (demo === "phototab") {
        const tabs = page.getByRole("tablist", { name: "Phototab Tabs" });
        await images.first().hover();
        await expect(tabs).toHaveCSS("translate", "0px");
        for (const name of ["Sea", "Forest", "Mountains"]) {
          const tab = tabs.getByRole("tab", { exact: true, name });
          await tab.click();
          await expect(tab).toHaveAttribute("aria-selected", "true");
          await expect(
            page.getByRole("img", { exact: true, name }),
          ).toBeVisible();
        }
        await page.mouse.move(1, 1);
        await expect(tabs).not.toHaveCSS("translate", "0px");
      }
      await page.screenshot({
        path: `/tmp/smoothui-semantic-${demo}-${width}.png`,
      });
    });
  }
}
