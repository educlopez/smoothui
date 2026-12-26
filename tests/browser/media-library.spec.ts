import { expect, test } from "@playwright/test";

test("curated collection contains 107 searchable assets", async ({ page }) => {
  await page.goto("/media");
  await expect(page.locator("[data-media-card]")).toHaveCount(107);
  await page.getByRole("button", { exact: true, name: "People" }).click();
  await expect(page.locator("[data-media-card]")).toHaveCount(50);
  await page.getByRole("button", { exact: true, name: "Landscapes" }).click();
  await expect(page.locator("[data-media-card]")).toHaveCount(31);
  await page.getByRole("button", { exact: true, name: "All" }).click();
  await page
    .getByRole("searchbox", { name: "Search images" })
    .fill("summit-clouds");
  await expect(page.locator("[data-media-card]")).toHaveCount(1);
});

test("preview supports keyboard, copy outcomes and focus restoration", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          (window as unknown as { copied: string }).copied = text;
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto("/media");
  const trigger = page.getByRole("button", {
    exact: true,
    name: "Preview summit-clouds",
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { exact: true, name: "Copy URL" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Source URL copied.");
  expect(
    await page.evaluate(() => (window as unknown as { copied: string }).copied),
  ).toBe("https://smoothui.dev/examples/gallery-art/summit-clouds.webp");
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("Denied"));
  });
  await dialog
    .getByRole("button", { exact: true, name: "Copy reference" })
    .click();
  await expect(dialog.getByRole("status")).toContainText("Could not copy");
  await expect(
    dialog.getByRole("button", { exact: true, name: "Copy URL" }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

for (const width of [390, 1440]) {
  test(`gallery and original preview fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/media");
    const cards = page.locator("[data-media-card]");
    await expect(cards).toHaveCount(107);
    await expect(cards.first().locator("img")).toHaveJSProperty(
      "complete",
      true,
    );
    expect(
      await cards
        .first()
        .locator("img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    await page.screenshot({ path: `/tmp/smoothui-media-${width}.png` });
    await page
      .getByRole("button", { exact: true, name: "Preview summit-clouds" })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("img")).toHaveCSS("object-fit", "contain");
    await expect
      .poll(() =>
        dialog
          .locator("img")
          .evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    const box = await dialog.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(width);
    await dialog.screenshot({
      path: `/tmp/smoothui-media-preview-${width}.png`,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("nature photos are separate from the remaining collection", async ({
  page,
}) => {
  await page.goto("/media");
  await page
    .getByRole("button", { exact: true, name: "Nature collection" })
    .click();
  const cards = page.locator("[data-media-card]");
  await expect(cards).toHaveCount(31);
  for (const card of [cards.first(), cards.last()]) {
    const image = card.locator("img");
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
      .toBeGreaterThan(0);
  }
  await page
    .getByRole("button", { exact: true, name: "Preview summit-clouds" })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { exact: true, name: "pin-gallery" }),
  ).toHaveAttribute("href", "/docs/components/pin-gallery");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { exact: true, name: "Other collections" })
    .click();
  await expect(page.locator("[data-media-card]")).toHaveCount(76);
});

test("people filters preserve catalog labels and animal separation", async ({
  page,
}) => {
  await page.goto("/media");
  await page.getByRole("button", { exact: true, name: "People" }).click();
  for (const [name, count] of [
    ["Women", 26],
    ["Men", 20],
    ["Nonbinary", 4],
    ["Unspecified", 0],
  ] as const) {
    await page.getByRole("button", { exact: true, name }).click();
    await expect(page.locator("[data-media-card]")).toHaveCount(count);
  }
  await page.getByRole("button", { exact: true, name: "Animals" }).click();
  await expect(page.locator("[data-media-card]")).toHaveCount(18);
  await page
    .getByRole("button", { exact: true, name: "Preview maple-golden" })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Generated dog portrait",
  );
});

for (const demo of [
  "card-swipe-deck",
  "interactive-image-selector",
  "hover-expand",
  "hover-image-list",
]) {
  test(`${demo} renders imported cast imagery`, async ({ page }) => {
    await page.goto(`/preview/${demo}`);
    const images = page.locator(
      'img[src*="/examples/people/"], img[src*="/examples/animals/"], img[src*="/examples/avatars/"]',
    );
    if (demo === "hover-image-list") {
      const row = page.getByRole("button", { name: /Maya Solis/ });
      await row.scrollIntoViewIfNeeded();
      await row.hover({ force: true });
      await expect.poll(() => images.count()).toBeGreaterThan(0);
    }
    const image = images.first();
    await expect(image).toBeAttached();
    await expect
      .poll(() =>
        image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  });
}

test("cursor-follow decodes both local landscapes and preserves their captions", async ({
  page,
}) => {
  await page.goto("/preview/cursor-follow");
  const landscapes = page.getByRole("figure");
  await expect(landscapes).toHaveCount(2);
  for (const [index, title, source] of [
    [0, "Volcanic Coast", "/examples/gallery-art/volcanic-coast.webp"],
    [1, "Glacial Lagoon", "/examples/gallery-art/glacial-lagoon.webp"],
  ] as const) {
    const figure = landscapes.nth(index);
    await expect(figure).toContainText(title);
    await expect
      .poll(() =>
        figure.locator("img").evaluate((image: HTMLImageElement) => {
          if (!image.naturalWidth) {
            return null;
          }
          const url = new URL(image.currentSrc, location.origin);
          return url.searchParams.get("url") ?? url.pathname;
        }),
      )
      .toBe(source);
  }
});

test("Photo Stack decodes local landscape art and keeps focus while cycling", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/photo-stack");
  const first = page.locator('[data-front-photo="cove"] img');
  await expect(first).toHaveAttribute("src", /\/tidal-cove\.webp$/);
  await expect
    .poll(() => first.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBeGreaterThan(0);
  const control = page.getByRole("button", {
    name: "Tidal cove — next photo",
  });
  await control.press("Enter");
  const next = page.getByRole("button", { name: /Rice terraces.*next photo/ });
  await expect(next).toBeFocused();
  await expect(
    page.locator('[data-front-photo="terraces"] img'),
  ).toHaveAttribute("src", /\/emerald-terraces\.webp$/);
});

test("Time Machine Stack renders local landscape art and advances with the keyboard", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/time-machine-stack");
  const stack = page.getByRole("listbox", { name: "Time machine stack" });
  const cover = stack.locator('img[src$="/volcanic-coast.webp"]');
  await expect(cover).toBeVisible();
  await expect
    .poll(() =>
      cover.evaluate((node) => (node as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(async () => {
    const current = await stack.getAttribute("aria-activedescendant");
    if (current?.includes("volcanic-coast")) {
      await stack.press("ArrowDown");
    }
    expect(await stack.getAttribute("aria-activedescendant")).toMatch(
      /glacial-lagoon/,
    );
  }).toPass({ timeout: 7000 });
});

for (const width of [390, 1440]) {
  test(`Unsplash products render in square demos and gallery crops at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/preview/product-card");
    for (const name of ["Ivory runner", "Ivory headphones"]) {
      const image = page.getByRole("img", { exact: true, name });
      await expect(image).toBeVisible();
      await expect
        .poll(() =>
          image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    await page.screenshot({ path: `/tmp/smoothui-products-demo-${width}.png` });
    await page.goto("/media");
    await page.getByRole("button", { exact: true, name: "Products" }).click();
    const cards = page.locator("[data-media-card]");
    await expect(cards).toHaveCount(2);
    await expect
      .poll(() =>
        cards
          .locator("img")
          .evaluateAll((images) =>
            images.every((node) => (node as HTMLImageElement).naturalWidth > 0),
          ),
      )
      .toBe(true);
    await page.screenshot({
      path: `/tmp/smoothui-products-gallery-${width}.png`,
    });
    await page
      .getByRole("button", { exact: true, name: "Preview headphones" })
      .click();
    await expect(page.getByRole("dialog").locator("img")).toHaveAttribute(
      "src",
      "/examples/products/headphones.webp",
    );
  });
}

for (const width of [390, 1440]) {
  test(`card art stays complete and foil controls work at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/preview/holographic-foil");
    const image = page.getByRole("img", {
      exact: true,
      name: "Japanese Lugia V holographic trading card",
    });
    await expect(image).toBeVisible();
    await expect
      .poll(() =>
        image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
      )
      .toBe(868);
    const bounds = await image.boundingBox();
    expect((bounds?.width ?? 0) / (bounds?.height ?? 1)).toBeCloseTo(
      868 / 1212,
      2,
    );
    const flip = page.getByRole("button", { name: "Show back of card" });
    await flip.press("Enter");
    await expect(
      page.getByRole("img", {
        name: "Back of Japanese Lugia V holographic trading card",
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Show front of card" })
      .press("Space");
    await expect(image).toBeVisible();
    const options = page.getByRole("button", { name: "Options" });
    await options.click();
    const preset = page.getByRole("combobox", { name: "Preset" });
    for (const name of [
      "Stars",
      "Shards",
      "Cosmos",
      "Rainbow",
      "Swirl",
      "Glitter",
      "Gold",
      "Bursts",
    ]) {
      await preset.click();
      await page.getByRole("option", { exact: true, name }).click();
      await expect(preset).toHaveText(name);
      await expect(options).toHaveAttribute("aria-expanded", "true");
    }
    await preset.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await preset.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(options).toHaveAttribute("aria-expanded", "true");
    await preset.press("Escape");
    await expect(options).toHaveAttribute("aria-expanded", "false");
    await page.goto("/media");
    await page.getByRole("button", { exact: true, name: "Card art" }).click();
    await expect(page.locator("[data-media-card]")).toHaveCount(2);
    const thumbnail = page
      .getByRole("button", { exact: true, name: "Preview lugia-v" })
      .locator("img");
    await expect(thumbnail).toHaveCSS("object-fit", "contain");
    await expect
      .poll(() =>
        thumbnail.evaluate((node) => (node as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await page.screenshot({
      path: `/tmp/smoothui-lugia-gallery-${width}.png`,
    });
    await page
      .getByRole("button", { exact: true, name: "Preview lugia-v" })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Lugia V");
    await expect(page.getByRole("dialog").locator("img")).toHaveCSS(
      "object-fit",
      "contain",
    );
  });
}
