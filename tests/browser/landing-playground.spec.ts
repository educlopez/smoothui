import { expect, test } from "@playwright/test";
import { HERO_FEATURED } from "../../apps/docs/lib/hero-featured";

const PLAYGROUND_TITLE = /Playground/;
const ALLO_FONT = /allo/i;
const SHOWCASE_CARD_COUNT = 14;

test("the scrolled navbar fits the GitHub count and matches the floating controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route("**/api/github", (route) =>
    route.fulfill({
      json: { stars: 1151, url: "https://github.com/educlopez/smoothui" },
    }),
  );
  await page.goto("/");
  const menu = page.locator(".navbar-menu .menu-list");
  await expect(menu.getByText("1,151")).toBeAttached();
  await page.mouse.wheel(0, 400);
  const slot = page.locator(".navbar-menu.is-scrolled .nav-slot").last();
  await expect(slot).toHaveCSS("opacity", "1");
  await expect
    .poll(() =>
      slot.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return [...element.querySelectorAll("svg, span")].every((child) => {
          const rect = child.getBoundingClientRect();
          return (
            rect.width > 0 && rect.left >= box.left && rect.right <= box.right
          );
        });
      }),
    )
    .toBe(true);
  const radius = await page
    .locator("[data-floating-island]")
    .first()
    .evaluate((element) => getComputedStyle(element).borderRadius);
  await expect(menu).toHaveCSS("border-radius", radius);
});

test.describe("mobile landing", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { height: 844, width: 390 },
  });
  test("all fourteen cards fit and expose their documentation arrows on touch", async ({
    page,
  }) => {
    await page.goto("/");
    const cards = page.locator("[data-showcase]");
    await expect(cards).toHaveCount(SHOWCASE_CARD_COUNT);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const arrow = card.locator(":scope > a");
      await expect(arrow).toHaveCSS("opacity", "1");
      const bounds = await card.boundingBox();
      expect(bounds?.x).toBeGreaterThanOrEqual(0);
      expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(390);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  });
});

test("legacy themes URL preserves the shared preset in Playground", async ({
  page,
}) => {
  await page.goto("/themes?preset=s1.candy.16.20.mono.warm");
  await expect(page).toHaveURL("/playground?preset=s1.candy.16.20.mono.warm");
  await expect(page).toHaveTitle(PLAYGROUND_TITLE);
  await expect(
    page.getByRole("heading", { name: "SmoothUI Playground" }),
  ).toBeAttached();
});

test("showcase cards show only the demo and its documentation link", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator("[data-showcase]");
  await expect(cards).toHaveCount(SHOWCASE_CARD_COUNT);
  await expect(cards.locator("footer")).toHaveCount(0);
  const dialog = page.locator('[data-showcase="dialog"]');
  await expect(
    dialog.getByRole("link", { name: "View Dialog documentation" }),
  ).toHaveAttribute("href", "/docs/primitives/dialog");
  await expect(dialog.locator(":scope > :not(figure, a)")).toHaveCount(0);
  const counter = page.locator('[data-showcase="number-flow"]');
  await counter.scrollIntoViewIfNeeded();
  await expect(counter.locator("output")).toHaveText("128");
  await counter.getByRole("button", { name: "Increase number" }).click();
  await expect(counter.locator("output")).toHaveText("129");
  const link = counter.getByRole("link", {
    name: "View Number Flow documentation",
  });
  await link.focus();
  await expect(link).toHaveCSS("opacity", "1");
  const bounds = await link.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(40);
  expect(bounds?.height).toBeGreaterThanOrEqual(40);
});

test("photo tabs and passport remain keyboard operable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const photo = page.locator('[data-showcase="phototab"]');
  await photo.scrollIntoViewIfNeeded();
  const tab = photo.getByRole("tab").nth(1);
  await tab.focus();
  await page.keyboard.press("Enter");
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const passport = page.locator(
    '[data-showcase="field-passport"] [data-passport-toggle]',
  );
  await passport.scrollIntoViewIfNeeded();
  await passport.focus();
  await page.keyboard.press("Space");
  await expect(passport).toHaveAttribute("aria-expanded", "true");
});

test("community mentions link directly to their sources by keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const mentions = page.locator("#community-mentions");
  const sources = mentions.getByRole("link");
  await expect(sources).toHaveCount(4);
  for (const source of await sources.all()) {
    await expect(source).toHaveAttribute("href", /^https:\/\//);
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("rel", /noopener/);
    await source.focus();
    await expect(source).toBeFocused();
  }
});

test("intrinsic showcase demos remain horizontally centered", async ({
  page,
}) => {
  await page.setViewportSize({ height: 1000, width: 1440 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [slug, selector] of [
    ["phototab", "[role=tablist]"],
    ["image-metadata-preview", "img"],
  ]) {
    const card = page.locator(`[data-showcase="${slug}"]`);
    await card.scrollIntoViewIfNeeded();
    const item = card.locator(selector).first();
    await expect(item).toBeVisible();
    const box = await card.boundingBox();
    const target = await item.boundingBox();
    expect(
      Math.abs(
        (box?.x ?? 0) +
          (box?.width ?? 0) / 2 -
          (target?.x ?? 0) -
          (target?.width ?? 0) / 2,
      ),
      slug,
    ).toBeLessThan(20);
  }
});

test("the home island is centered and static with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.locator('[data-showcase="dynamic-island"]');
  await card.scrollIntoViewIfNeeded();
  const scene = card.locator("[data-island-scene]");
  const pill = scene.locator("[data-status-island]");
  await expect(pill).toBeVisible();
  await expect(scene).toHaveAttribute("data-island-scene", "work");
  await expect(pill).toHaveAttribute("data-status-island", "closed");
  await expect(card.getByRole("button")).toHaveCount(0);
  const outer = await card.boundingBox();
  const inner = await pill.boundingBox();
  const visibleCenter = (inner?.y ?? 0) + (inner?.height ?? 0) / 2;
  expect(
    Math.abs(visibleCenter - (outer?.y ?? 0) - (outer?.height ?? 0) / 2),
  ).toBeLessThan(12);
});

test("the home island automatically plays the shared component scenes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const card = page.locator('[data-showcase="dynamic-island"]');
  await card.scrollIntoViewIfNeeded();
  const scene = card.locator("[data-island-scene]");
  await expect(scene).toHaveAttribute("data-island-scene", "work");
  await expect(scene.locator('[data-status-island="open"]')).toBeVisible();
  await expect(scene).toHaveAttribute("data-island-scene", "spotify");
  await expect(scene).toContainText("In the End");
  await expect(card.getByRole("button")).toHaveCount(0);
});

test("hovering the plus gathers the agents into an overlapping cluster", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const agents = page.getByRole("list", { name: "AI agent resources" });
  const more = agents.getByRole("button", { name: "More AI agents" });
  const gap = async () => {
    const bounds = await agents
      .getByRole("link")
      .evaluateAll((links) =>
        links.slice(0, 2).map((link) => link.getBoundingClientRect().left),
      );
    return bounds[1] - bounds[0];
  };
  const restingGap = await gap();
  await more.hover();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect.poll(gap).toBeLessThan(restingGap - 1);
  await expect(agents.getByRole("link")).toHaveCount(7);
  await expect
    .poll(() =>
      agents.getByRole("link").evaluateAll((links) => {
        const [primary, extra] = [links[0], links[4]];
        const top = primary.firstElementChild?.getBoundingClientRect();
        const bottom = extra.firstElementChild?.getBoundingClientRect();
        return (
          top &&
          bottom &&
          top.right > bottom.left &&
          top.bottom > bottom.top &&
          extra.getBoundingClientRect().top -
            primary.getBoundingClientRect().top >=
            39 &&
          links.every((link) => {
            const { x, y, width, height } = link.getBoundingClientRect();
            return link.contains(
              document.elementFromPoint(x + width / 2, y + height / 2),
            );
          })
        );
      }),
    )
    .toBe(true);
  const openCode = agents.getByRole("link", { name: "OpenCode" });
  await expect
    .poll(() =>
      openCode.evaluate((link) => {
        const { x, y, width, height } = link.getBoundingClientRect();
        return link.contains(
          document.elementFromPoint(x + width / 2, y + height / 2),
        );
      }),
    )
    .toBe(true);
  const bounds = await openCode.boundingBox();
  if (!bounds) {
    throw new Error("OpenCode has no visible bounds");
  }
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await expect
    .poll(() => openCode.evaluate((link) => link.matches(":hover")))
    .toBe(true);
  await expect(agents.getByRole("link")).toHaveCount(7);
  await page.mouse.move(bounds.x, bounds.y + bounds.height + 4);
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(agents.getByRole("link")).toHaveCount(4);
});

test("Allo is loaded for docs reading while code stays monospace", async ({
  page,
}) => {
  await page.goto("/docs/components/siri-orb");
  const title = page.locator("#nd-page h1");
  const paragraph = page.locator("#nd-page .prose p").first();
  const code = page.locator("#nd-page code").first();
  await expect(title).toHaveCSS("font-family", ALLO_FONT);
  await expect(paragraph).toHaveCSS("font-family", ALLO_FONT);
  await expect(paragraph).toHaveCSS("font-optical-sizing", "auto");
  await expect(code).toHaveCSS("font-family", /monospace/i);
  expect(
    await paragraph.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some(
        (face) => /allo/i.test(face.family) && face.status === "loaded",
      );
    }),
  ).toBe(true);
});

for (const width of [390, 1440]) {
  test(`metadata expands within its frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/");
    const metadata = page.locator('[data-showcase="image-metadata-preview"]');
    await expect(async () => {
      await metadata.scrollIntoViewIfNeeded();
    }).toPass({ timeout: 5000 });
    await metadata
      .getByRole("button", { exact: true, name: "Open Metadata Preview" })
      .click();
    await expect(
      metadata.getByRole("button", { name: "Close metadata preview" }),
    ).toBeVisible();
    await expect
      .poll(async () => {
        const card = await metadata.boundingBox();
        const img = await metadata.locator("img").boundingBox();
        return (img?.y ?? 0) - (card?.y ?? 0);
      })
      .toBeGreaterThanOrEqual(0);
    await metadata
      .getByRole("button", { name: "Close metadata preview" })
      .click();
    await expect(
      metadata.getByRole("button", {
        exact: true,
        name: "Open Metadata Preview",
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });

  test(`portalled profile editing leaves the frame stable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/");
    const avatar = page.locator('[data-showcase="user-account-avatar"]');
    await expect(async () => {
      await avatar.scrollIntoViewIfNeeded();
    }).toPass({ timeout: 5000 });
    const trigger = avatar.getByRole("button", { name: "User Avatar" });
    await trigger.scrollIntoViewIfNeeded();
    const geometry = () =>
      avatar.evaluate((element) => {
        const card = element.getBoundingClientRect();
        const button = element.querySelector("button")?.getBoundingClientRect();
        return {
          height: card.height,
          triggerOffset: (button?.top ?? 0) - card.top,
        };
      });
    const before = await geometry();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(avatar.getByRole("dialog")).toHaveCount(0);
    const edit = dialog.getByRole("button", {
      exact: true,
      name: "Edit Profile",
    });
    await edit.click();
    const name = dialog.getByLabel("Name", { exact: true });
    await expect(name).toBeVisible();
    await expect.poll(geometry).toEqual(before);
    await expect
      .poll(async () => {
        const menu = await dialog.boundingBox();
        return Boolean(
          menu &&
          menu.x >= 0 &&
          menu.y >= 0 &&
          menu.x + menu.width <= width + 1 &&
          menu.y + menu.height <= 901,
        );
      })
      .toBe(true);
    await page.keyboard.press("Tab");
    await expect(name).toBeFocused();
    await name.fill("Jane Updated");
    await dialog.getByRole("button", { name: "Save Changes" }).click();
    await expect(name).toHaveCount(0);
    await edit.click();
    await expect(name).toHaveValue("Jane Updated");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });

  test(`the island stays inert at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/");
    const island = page.locator('[data-showcase="dynamic-island"]');
    await expect(async () => {
      await island.scrollIntoViewIfNeeded();
    }).toPass({ timeout: 5000 });
    await expect(island.locator("[data-island-scene]")).toHaveAttribute(
      "inert",
      "",
    );
    await expect(island.getByRole("button")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("metadata preserves nonreduced moving-image expansion inside frame", async ({
  page,
}) => {
  await page.goto("/");
  const card = page.locator('[data-showcase="image-metadata-preview"]');
  await card.scrollIntoViewIfNeeded();
  const photo = card.locator("img").locator("..");
  await card
    .getByRole("button", { exact: true, name: "Open Metadata Preview" })
    .click();
  await expect
    .poll(() =>
      photo.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42),
    )
    .toBeLessThan(-1);
  const mid = await photo.evaluate(
    (e) => new DOMMatrix(getComputedStyle(e).transform).m42,
  );
  await page.waitForTimeout(350);
  const end = await photo.evaluate(
    (e) => new DOMMatrix(getComputedStyle(e).transform).m42,
  );
  expect(end).toBeLessThanOrEqual(mid);
  const frame = await card.boundingBox();
  const image = await card.locator("img").boundingBox();
  expect(image.y).toBeGreaterThanOrEqual(frame.y);
  await card.getByRole("button", { name: "Close metadata preview" }).click();
  await expect
    .poll(() =>
      photo.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42),
    )
    .toBe(0);
});

for (const width of [390, 1440, 1920]) {
  test(`landing section surfaces share canonical gutters at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const gutter = width < 1024 ? 20 : 40;
    const expectedWidth = Math.min(1360, width - gutter * 2);
    const expectedLeft = (width - expectedWidth) / 2;
    const rails = page.locator("[data-landing-rail]");
    await expect(rails).toHaveCount(10);
    for (const rail of await rails.all()) {
      const bounds = await rail.boundingBox();
      expect(bounds?.x).toBeCloseTo(expectedLeft, 0);
      expect(bounds?.width).toBeCloseTo(expectedWidth, 0);
    }
    await expect(
      page.getByRole("heading", { name: "From the blog" }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

for (const width of [390, 1440]) {
  test(`footer alignment and focused hero message at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText("React components.Made to move.");
    await page.evaluate(() => document.fonts.ready);
    await expect(heading).toHaveCSS("font-family", ALLO_FONT);
    await expect(page.locator("h2.font-allo-display").first()).toHaveCSS(
      "font-family",
      ALLO_FONT,
    );
    await expect(page.locator("footer [data-footer-wordmark]")).toHaveCount(0);
    const hero = heading.locator("xpath=ancestor::section[1]");
    const heroIntro = heading.locator("..");
    await expect(
      heroIntro.getByRole("link", { name: "Explore components" }),
    ).toHaveAttribute("href", "/docs/components");
    await expect(
      heroIntro.getByRole("link", { name: "1,000+ stars on GitHub" }),
    ).toHaveCount(0);
    await expect(
      page.locator('a[href="https://github.com/educlopez/smoothui"]').first(),
    ).toBeAttached();
    await expect(
      hero.getByRole("list", { name: "Drink pairings" }),
    ).toHaveCount(0);
    const agents = heroIntro.getByRole("list", { name: "AI agent resources" });
    await expect(agents.getByRole("link")).toHaveCount(4);
    await Promise.all(
      ["Claude Code", "Grok Build", "ChatGPT", "Grok Bot"].map(async (name) => {
        const agent = agents.getByRole("link", { exact: true, name });
        await expect(agent).toBeVisible();
        await expect(agent.locator("img")).toHaveJSProperty("naturalWidth", 96);
      }),
    );
    const more = agents.getByRole("button", { name: "More AI agents" });
    const closedRowBounds = await agents.boundingBox();
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(agents.getByRole("link")).toHaveCount(7);
    expect((await agents.boundingBox())?.height).toBe(closedRowBounds?.height);
    await expect(agents.getByRole("link", { name: "OpenCode" })).toBeFocused();
    await expect(
      agents.getByRole("link", { exact: true, name: "Pi" }),
    ).toBeVisible();
    await expect(
      agents.getByRole("link", { name: "Gemini CLI" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(agents.getByRole("link")).toHaveCount(4);
    await expect(more).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      heroIntro.getByRole("link", { name: "Explore components" }),
    ).toBeFocused();
    await expect(heroIntro.getByRole("link")).toHaveCount(5);
    await expect(heroIntro.locator("code")).toHaveCount(0);
    await expect(
      hero.getByRole("img", { name: "Vercel Open Source Software Program" }),
    ).toHaveCount(0);
    await expect(
      page
        .locator("footer")
        .getByText("Animated React components with smooth Motion animations.", {
          exact: false,
        })
        .locator("..")
        .getByRole("link", { name: "Vercel Open Source Software Program" }),
    ).toHaveAttribute(
      "href",
      "https://vercel.com/blog/vercel-open-source-program-winter-2026-cohort#smoothui",
    );
    await hero.screenshot({ path: `/tmp/smoothui-hero-refined-${width}.png` });
    const expectedWidth = Math.min(1360, width - (width < 1024 ? 40 : 80));
    const expectedLeft = (width - expectedWidth) / 2;
    const footerGrid = page.locator("footer [data-landing-rail]");
    await footerGrid.scrollIntoViewIfNeeded();
    const footerBounds = await footerGrid.boundingBox();
    expect(footerBounds?.x).toBeCloseTo(expectedLeft, 0);
    expect(footerBounds?.width).toBeCloseTo(expectedWidth, 0);
    await page
      .locator("footer.relative")
      .screenshot({ path: `/tmp/smoothui-footer-${width}.png` });
    const faq = page
      .getByRole("heading", { name: "Frequently asked questions" })
      .locator("xpath=ancestor::section[1]")
      .locator(".w-full.max-w-3xl");
    const faqBounds = await faq.boundingBox();
    expect(faqBounds?.width).toBeCloseTo(Math.min(768, expectedWidth), 0);
    const faqLeft =
      width >= 1024
        ? expectedLeft + 32 + (expectedWidth - 32) / 3
        : expectedLeft;
    expect(faqBounds?.x).toBeCloseTo(faqLeft, 0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

for (const width of [390, 1440]) {
  test(`hero fold tunnel spans ${width}px and supports keyboard navigation`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const archive = page.getByRole("region", { name: "Featured components" });
    await archive.scrollIntoViewIfNeeded();
    const canvas = archive.locator("canvas");
    await expect(canvas).toBeVisible();
    const bounds = await canvas.boundingBox();
    expect(bounds?.x).toBe(0);
    expect(bounds?.width).toBe(width);
    const gutter = width < 1024 ? 20 : 40;
    const showcase = page.locator("[data-showcase]").first().locator("..");
    const showcaseBounds = await showcase.boundingBox();
    const frameWidth = Math.min(1360, width - gutter * 2);
    expect(showcaseBounds?.x).toBe((width - frameWidth) / 2);
    expect(showcaseBounds?.width).toBe(frameWidth);
    await expect(
      archive.getByRole("link", { name: "Holographic Foil" }),
    ).toHaveAttribute("href", "/docs/components/holographic-foil");
    await expect(archive.getByRole("listitem")).toHaveCount(
      HERO_FEATURED.length,
    );
    await expect(archive.getByRole("button")).toHaveCount(0);

    const centre = archive.getByRole("link", { name: "Holographic Foil" });
    await centre.press("ArrowRight");
    const next = archive.getByRole("link", { name: "Gel Type" });
    await expect(next).toHaveAttribute("href", "/docs/components/gel-type");
    await next.press("ArrowLeft");
    await expect(centre).toBeVisible();

    await expect(
      page.getByText("Pairs well with", { exact: true }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("landing playground switches shelves and restores all previews", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const cards = page.locator("[data-showcase]");
  await expect(cards).toHaveCount(SHOWCASE_CARD_COUNT);
  const media = page.getByRole("tab", { exact: true, name: "Media" });
  await media.press("Enter");
  await expect(media).toHaveAttribute("aria-selected", "true");
  await expect(cards).toHaveCount(4);
  await expect(
    cards.locator("..").first().getByText("Number Flow", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("tab", { exact: true, name: "All" }).press("Enter");
  await expect(cards).toHaveCount(SHOWCASE_CARD_COUNT);
  await expect(
    page.getByRole("link", { name: "Browse components" }).last(),
  ).toHaveAttribute("href", "/docs/components");
});

test("home MCP preview updates through the Scrubber without exposing code", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const section = page.locator("#mcp-preview");
  const bands = section.getByRole("slider", { name: "Bands" });
  await expect(bands).toHaveAttribute("aria-valuenow", "4");
  await bands.press("ArrowRight");
  await expect(bands).toHaveAttribute("aria-valuenow", "5");
  await expect(section.locator("code")).toHaveCount(0);
  await expect(section.getByRole("img", { name: "Claude" })).toBeVisible();
  await expect(
    section.getByRole("link", { name: "Set up MCP" }),
  ).toHaveAttribute("href", "/docs/guides/mcp");
  await expect(page.locator("footer [data-footer-wordmark]")).toHaveCount(0);
});

test("the hero never flashes the flat carousel while textures are loading", async ({
  page,
}) => {
  let release: () => void = () => undefined;
  const waitForTexture = new Promise<void>((resolve) => {
    release = () => resolve();
  });
  await page.route("**/hero/fold-tunnel/gel-type.webp", async (route) => {
    await waitForTexture;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const hero = page.getByRole("region", { name: "Featured components" });
    await expect(hero.locator("[data-tunnel-loading]")).toBeVisible();
    await expect(hero.getByRole("link")).toHaveCount(0);
    await expect(hero.locator("canvas")).toBeHidden();
    release();
    await expect(hero.locator('[data-tunnel-state="ready"]')).toBeVisible();
    await expect(
      hero.getByRole("link", { name: "Holographic Foil" }),
    ).toBeVisible();
    await expect(hero.locator("[data-tunnel-loading]")).toHaveCount(0);
  } finally {
    release();
  }
});

test("hero fold tunnel keeps its links when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith("webgl")) {
        return null;
      }
      return Reflect.apply(original, this, args);
    };
  });
  await page.goto("/");
  const archive = page.getByRole("region", { name: "Featured components" });
  await archive.scrollIntoViewIfNeeded();
  await expect(archive.locator("canvas")).toBeHidden();
  await expect(archive.getByRole("link")).toHaveCount(HERO_FEATURED.length);
  await expect(
    archive.getByRole("link", { name: "Holographic Foil" }),
  ).toHaveAttribute("href", "/docs/components/holographic-foil");
});

for (const width of [320, 390]) {
  test(`landing document does not scroll horizontally at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 844, width });
    await page.goto("/");
    await expect
      .poll(async () =>
        page.evaluate(() => document.documentElement.scrollWidth),
      )
      .toBeLessThanOrEqual(width);
    const gel = page.locator('[data-showcase="gel-type"]');
    await gel.scrollIntoViewIfNeeded();
    await expect
      .poll(async () =>
        page.evaluate(() => document.documentElement.scrollWidth),
      )
      .toBeLessThanOrEqual(width);
  });
}

test("hero blocks docs page emits no console warnings", async ({ page }) => {
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") {
      warnings.push(message.text());
    }
  });
  await page.goto("/docs/blocks/hero", { waitUntil: "load" });
  await page.locator("iframe").first().waitFor({ state: "attached" });
  await page.waitForTimeout(2500);
  expect(warnings, warnings.join("\n")).toEqual([]);
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`number flow preserves layout and rolling carry with ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    const counter = page.locator('[data-showcase="number-flow"]');
    await counter.scrollIntoViewIfNeeded();
    const plus = counter.getByRole("button", { name: "Increase number" });
    await expect(counter.locator("output")).toHaveText("128");
    await plus.click();
    await expect(counter.locator("output")).toHaveText("129");
    await plus.click();
    await expect(counter.locator("output")).toHaveText("130");
    if (reducedMotion === "no-preference") {
      expect(
        await counter.evaluate(
          (element) =>
            element
              .getAnimations({ subtree: true })
              .filter((animation) => animation.playState === "running").length,
        ),
      ).toBeGreaterThan(0);
    }
    await counter.getByRole("button", { name: "Decrease number" }).click();
    await expect(counter.locator("output")).toHaveText("129");
    await page.waitForTimeout(350);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ height: 1000, width });
      const centers = await plus.evaluate((button) => {
        const rect = button.getBoundingClientRect();
        const icon = button.querySelector("svg")?.getBoundingClientRect();
        return {
          x: icon ? icon.x + icon.width / 2 - rect.x - rect.width / 2 : 99,
          y: icon ? icon.y + icon.height / 2 - rect.y - rect.height / 2 : 99,
        };
      });
      expect(Math.abs(centers.x)).toBeLessThan(1);
      expect(Math.abs(centers.y)).toBeLessThan(1);
      await counter.screenshot({
        path: `/tmp/smoothui-numberflow-${width}-${reducedMotion}.png`,
      });
    }
  });
}

test("mentions disclose more sourced links without exposing hidden rows", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("#community-mentions");
  const button = section.getByRole("button", { name: "Show all 22 posts" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(section.getByRole("link")).toHaveCount(4);
  await button.press("Enter");
  await expect(button).toHaveCount(0);
  await expect(section.getByRole("link")).toHaveCount(22);
  await section
    .getByRole("button", { name: "Show fewer posts" })
    .press("Enter");
  await expect(section.getByRole("link")).toHaveCount(4);
});

test("home includes both templates, unruled FAQs and compact footer controls", async ({
  page,
}) => {
  await page.goto("/");
  for (const slug of ["chat", "dashboard"]) {
    await expect(
      page.locator(`#templates a[href="/docs/templates/${slug}"]`),
    ).toBeVisible();
  }
  const faq = page
    .getByRole("heading", { name: "Frequently asked questions" })
    .locator("xpath=ancestor::section[1]")
    .locator(":scope > div")
    .first();
  await expect(faq).toHaveCSS("border-top-width", "0px");
  await expect(faq).toHaveCSS("border-bottom-width", "0px");
  await expect(page.getByText("Make the next", { exact: false })).toHaveCount(
    0,
  );
  await expect(page.locator('footer a[href="/home.md"]')).toBeVisible();
});

test("desktop workspace shares a row and keeps the component filter beside its title", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/");
  const heading = page.getByRole("heading", {
    name: "What you see is what you install",
  });
  const tabs = page.getByRole("tablist", {
    name: "Filter interactive previews",
  });
  const titleBox = await heading.boundingBox();
  const tabsBox = await tabs.boundingBox();
  expect(tabsBox?.y).toBeCloseTo(titleBox?.y ?? 0, 0);
  expect(tabsBox?.x).toBeGreaterThan(titleBox?.x ?? 0);

  const workflow = await page.locator("[data-mcp-workflow]").boundingBox();
  const preview = await page.locator("[data-mcp-live-preview]").boundingBox();
  expect(workflow?.y).toBeCloseTo(preview?.y ?? 0, 0);
  expect(workflow?.height).toBeCloseTo(preview?.height ?? 0, 0);
});
