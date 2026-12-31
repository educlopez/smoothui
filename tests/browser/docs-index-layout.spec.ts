import { expect, test } from "@playwright/test";

const BLOCKS_CARD = /^Blocks/;
const BLOCK_PREVIEW_LINK = /^\/docs\/blocks\/.+#.+$/;
const LIVE_PREVIEW_LINK = /^\/blocks\/preview\/[a-z0-9-]+$/;
const LIVE_PREVIEW = /^Open live preview of /;
const NEW_TOGGLE = /^New \d+$/;
const TECHNOLOGY_QUERY = /\/docs\/components\?tech=gsap$/;
const FOOTER_BLOCKS = /\/docs\/blocks\?category=Footer$/;
const BACKGROUNDS = /category=Backgrounds$/;
const ALL_BLOCKS = /\/docs\/blocks$/;
const FILE_TREE = /\/docs\/components\/file-tree$/;
const FOLDED = /is-scrolled/;
const NEW_QUERY = /[?&]new=1/;
const comparison = 'a[href="/blog/best-react-animation-libraries"]';

for (const viewport of [
  { height: 900, width: 1440 },
  { height: 844, width: 390 },
]) {
  test.describe(`docs indexes at ${viewport.width}px`, () => {
    test.use({ viewport });

    test("the docs portal comes before the reading sections", async ({
      page,
    }) => {
      await page.goto("/docs");
      const main = page.getByRole("main");
      await expect(main).toHaveCount(1);
      const installerFill = await main
        .locator(".docs-panel:has([data-install-selection])")
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      await expect(page.locator(".home-page-shell")).toHaveCSS(
        "background-color",
        installerFill,
      );
      const portal = main.getByRole("region", {
        name: "SmoothUI documentation",
      });
      await expect(portal.getByRole("link")).toHaveCount(3);
      await expect(
        portal.getByRole("link", { name: BLOCKS_CARD }),
      ).toBeInViewport();
      await expect(
        main.getByRole("region", { name: "How to install" }),
      ).toBeVisible();
      await expect(
        main
          .getByRole("region", { exact: true, name: "Install command" })
          .locator("code"),
      ).toContainText("smooth-button");
      await expect(main.locator(comparison)).toHaveCount(1);
    });

    test("the blocks gallery fills the catalogue track above the reading copy", async ({
      page,
    }) => {
      await page.goto("/docs/blocks");
      const article = page.locator("#nd-page");
      const gallery = article.locator("[data-block-showcase]");
      const title = article.getByRole("heading", {
        level: 1,
        name: "UI Blocks",
      });
      await expect(title).toBeInViewport();
      const previews = gallery.locator("[data-showcase-preview]");
      await expect(previews).toHaveCount(35);
      await expect(previews.first().getByRole("link").first()).toHaveAttribute(
        "href",
        BLOCK_PREVIEW_LINK,
      );
      await expect(gallery.locator("video, iframe")).toHaveCount(0);
      await expect(previews.locator("picture")).toHaveCount(35);
      await expect(
        gallery.getByRole("navigation", { name: "Block categories" }),
      ).toBeVisible();
      await expect(
        previews.first().getByRole("link", { name: LIVE_PREVIEW }),
      ).toHaveAttribute("href", LIVE_PREVIEW_LINK);
      await expect(gallery.getByRole("link").first()).toBeInViewport();
      await expect(
        page.locator("[data-toc-popover], #nd-toc-popover"),
      ).toHaveCount(0);

      const description = article.getByRole("region", {
        name: "Using SmoothUI blocks",
      });
      await expect(description.locator(comparison)).toHaveCount(1);
      const galleryBox = await gallery.boundingBox();
      const titleBox = await title.boundingBox();
      expect(galleryBox?.width).toBeCloseTo(titleBox?.width ?? 0, 0);
      const firstPreview = await previews.first().boundingBox();
      expect(firstPreview?.width ?? 0).toBeGreaterThan(
        (galleryBox?.width ?? 0) * (viewport.width === 390 ? 0.95 : 0.3),
      );
      const dates = await previews
        .locator("time")
        .evaluateAll((items) =>
          items.map((item) => Date.parse(item.getAttribute("datetime") ?? "")),
        );
      expect(dates).toEqual([...dates].sort((a, b) => b - a));
      await gallery
        .getByRole("button", { exact: true, name: "Pricing" })
        .click();
      await expect(previews).toHaveCount(3);
      await gallery.getByRole("button", { exact: true, name: "All" }).click();
      await expect(previews).toHaveCount(35);
      await expect
        .poll(async () => {
          const grid = await gallery.boundingBox();
          const copy = await description.boundingBox();
          return grid && copy ? copy.y - (grid.y + grid.height) : -1;
        })
        .toBeGreaterThan(0);
    });

    test("templates share a row on desktop and stack on mobile", async ({
      page,
    }) => {
      await page.goto("/docs/templates");
      const gallery = page.locator("[data-template-showcase]");
      const width = (await gallery.boundingBox())?.width ?? 0;
      const mobile = viewport.width === 390;
      for (const slug of ["chat", "dashboard", "pitches", "workshop"]) {
        const card = gallery.locator(
          `[data-showcase-preview="${slug}-template"]`,
        );
        await expect(card.getByRole("link").first()).toHaveAttribute(
          "href",
          `/docs/templates/${slug}`,
        );
        await expect(card.locator("video, iframe")).toHaveCount(0);
        expect((await card.boundingBox())?.width).toBeCloseTo(
          mobile ? width : (width - 16) / 2,
          0,
        );
        const image = card.locator("picture img");
        await image.scrollIntoViewIfNeeded();
        await expect(image).toBeVisible();
        await expect
          .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
          .toBe(viewport.width === 390 ? 780 : 2400);
        await expect(
          card.getByRole("link", { name: LIVE_PREVIEW }),
        ).toHaveAttribute("href", `/blocks/preview/${slug}-template`);
      }
    });
  });
}

test("components list newest first and filter to the new ones", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components");
  const cards = page.locator("[data-catalogue-preview]");
  await expect(cards.first().locator('[data-change="New"]')).toBeVisible();
  const total = await cards.count();
  await page.getByRole("button", { name: NEW_TOGGLE }).click();
  await expect(page).toHaveURL(NEW_QUERY);
  await expect.poll(() => cards.count()).toBeLessThan(total);
  await expect(cards.locator('[data-change="New"]')).toHaveCount(
    await cards.count(),
  );
  await page.getByRole("button", { name: "Sort by: Newest" }).click();
  await page.getByRole("menuitemradio", { name: "Name" }).click();
  await expect(
    page.getByRole("button", { name: "Sort by: Name" }),
  ).toBeVisible();
  const titles = await cards.getByRole("link").allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
});

test("technology tabs filter the components without leaving the page", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components");
  const cards = page.locator("[data-catalogue-preview]");
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  const tabs = page.getByRole("navigation", { name: "Filter by technology" });
  await tabs.getByRole("button", { exact: true, name: "GSAP" }).click();
  await expect(page).toHaveURL(TECHNOLOGY_QUERY);
  await expect.poll(() => cards.count()).toBeLessThan(total);
  await expect(cards.first()).toBeVisible();
  await tabs.getByRole("button", { exact: true, name: "All" }).click();
  await expect(cards).toHaveCount(total);
});

test("the docs share the landing menu and its panels open above the page", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components");
  const menu = page.locator("#nd-subnav .site-menu");
  await expect(
    menu.getByRole("button", { name: "Components" }),
  ).toHaveAttribute("data-current", "true");
  await menu.getByRole("button", { name: "Blocks" }).click();
  const link = menu.getByRole("link", { name: "Footer" });
  await expect(link).toBeVisible();
  const heading = menu.getByText("Blocks", { exact: true }).last();
  await expect
    .poll(() =>
      heading.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const top = document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        return element === top;
      }),
    )
    .toBe(true);
  await link.click();
  await expect(page).toHaveURL(FOOTER_BLOCKS);
});

test("the menu opens the catalogues already filtered", async ({ page }) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components");
  const menu = page.locator("#nd-subnav .site-menu");
  const cards = page.locator("[data-catalogue-preview]");
  const total = await cards.count();
  // Hover opens the panel; the click that follows must leave it open.
  const components = menu.getByRole("button", { name: "Components" });
  // Retried: a pointer that arrives before hydration opens nothing.
  await expect(async () => {
    await page.mouse.move(700, 700);
    await components.hover();
    await expect(components).toHaveAttribute("data-state", "open", {
      timeout: 1000,
    });
  }).toPass();
  await components.click();
  await expect(components).toHaveAttribute("data-state", "open");
  await menu.getByRole("link", { name: "Backgrounds" }).click();
  await expect(page).toHaveURL(BACKGROUNDS);
  await expect.poll(() => cards.count()).toBeLessThan(total);

  await menu.getByRole("button", { name: "Blocks" }).click();
  await menu.getByRole("link", { name: "Pricing" }).click();
  const types = page.getByRole("navigation", { name: "Block categories" });
  await expect(types.getByRole("button", { name: "Pricing" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await types.getByRole("button", { exact: true, name: "All" }).click();
  await expect(page).toHaveURL(ALL_BLOCKS);
});

test("the sidebar opens only the group of the current page", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components/dock");
  const sidebar = page.locator("#nd-sidebar");
  const group = (name: string) => sidebar.getByRole("button", { name });
  const link = (name: string) =>
    sidebar.getByRole("link", { exact: true, name });
  await expect(group("Navigation")).toHaveAttribute("aria-expanded", "true");
  await expect(link("Dock")).toBeVisible();
  await expect(group("Interface")).toHaveAttribute("aria-expanded", "false");
  await expect(link("File Tree")).toHaveCount(0);
  await expect(
    sidebar.locator('a[href="/docs/components/file-tree"]'),
  ).toBeAttached();

  await group("Interface").click();
  await link("File Tree").click();
  await expect(page).toHaveURL(FILE_TREE);
  await expect(link("File Tree")).toHaveAttribute("aria-current", "page");
  await expect(link("Dock")).toBeVisible();
});

test("the menu folds on scroll and the columns take the freed corners", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components/dock");
  const menu = page.locator("#nd-subnav .site-menu");
  const row = page.locator("[data-reading-row]");
  const list = page.locator("#nd-sidebar [data-radix-scroll-area-viewport]");
  const top = async () => (await list.boundingBox())?.y ?? -1;
  await expect(row).toHaveAttribute("data-reading-row", "visible");
  await expect.poll(top).toBeGreaterThanOrEqual(56);

  await page.mouse.move(600, 500);
  // Retried: a scroll that arrives before hydration has no direction.
  await expect(async () => {
    await page.mouse.wheel(0, 700);
    await expect(row).toHaveAttribute("data-reading-row", "hidden", {
      timeout: 1000,
    });
  }).toPass();
  await expect(menu).toHaveClass(FOLDED);
  await expect.poll(top).toBeLessThan(24);
  const sidebar = await page
    .locator("[data-sidebar-placeholder]")
    .boundingBox();
  expect(sidebar?.y).toBe(0);
  expect(sidebar?.height).toBe(900);

  await page.mouse.wheel(0, -200);
  await expect(row).toHaveAttribute("data-reading-row", "visible");
  await page.mouse.wheel(0, -10_000);
  await expect(menu).not.toHaveClass(FOLDED);
  await expect.poll(top).toBeGreaterThanOrEqual(56);
});

test("the refreshed guide keeps search and package manager controls usable", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/guides/installation");
  const sidebarFill = await page
    .locator("#nd-sidebar")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect(page.locator("#nd-notebook-layout")).toHaveCSS(
    "background-color",
    sidebarFill,
  );
  await expect(
    page.getByRole("heading", { exact: true, level: 1, name: "Installation" }),
  ).toBeInViewport();
  const managers = page
    .getByRole("group", { exact: true, name: "Package manager" })
    .first();
  await managers.getByRole("button", { exact: true, name: "bun" }).click();
  await expect(
    managers.getByRole("button", { exact: true, name: "bun" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator(".docs-layout-search").click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog.getByPlaceholder("Search")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".docs-layout-search")).toBeFocused();
});

test("guide prose fills the code column without a sidebar separator", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/guides/migration-from-shadcn");
  const paragraph = page.getByText(
    "If you need to disable animations for specific instances",
    { exact: false },
  );
  const code = paragraph.locator("xpath=following-sibling::figure[1]");
  await expect(paragraph).toBeVisible();
  await expect(code).toBeVisible();
  const paragraphBox = await paragraph.boundingBox();
  const codeBox = await code.boundingBox();
  expect(paragraphBox?.x).toBeCloseTo(codeBox?.x ?? -1, 0);
  expect(paragraphBox?.width).toBeCloseTo(codeBox?.width ?? -1, 0);
  await expect(page.locator("#nd-sidebar")).toHaveCSS(
    "border-inline-end-width",
    "0px",
  );
});

test("guides keep primary links visible and fold technical reference", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/guides");
  const sidebar = page.locator("#nd-sidebar");
  const reference = sidebar.getByRole("button", {
    exact: true,
    name: "Reference",
  });
  await expect(reference).toHaveAttribute("aria-expanded", "false");
  await Promise.all(
    ["Installation", "Themes", "MCP Server"].map((name) =>
      expect(sidebar.getByRole("link", { exact: true, name })).toBeVisible(),
    ),
  );
  await reference.click();
  await expect(reference).toHaveAttribute("aria-expanded", "true");
  await Promise.all(
    ["nextjs", "api", "hooks", "utilities", "design-principles"].map((slug) =>
      expect(sidebar.locator(`a[href="/docs/guides/${slug}"]`)).toBeVisible(),
    ),
  );
  await page.goto("/docs/guides/nextjs");
  await expect(reference).toHaveAttribute("aria-expanded", "true");
});

test("shortened onboarding keeps install anchors and links to MCP setup", async ({
  page,
}) => {
  await page.goto("/docs/guides/getting-started#step-4-use-the-component");
  const render = page.getByRole("heading", { name: "Render it" });
  await expect(render).toHaveAttribute("id", "step-4-use-the-component");
  await expect(render).toHaveAttribute("data-fd-step", "3");
  await expect(
    page.locator("#nd-page pre code").filter({
      hasText: 'from "@/components/smoothui/siri-orb"',
    }),
  ).toBeVisible();

  await page.goto("/docs/guides/installation#add-multiple-components");
  await expect(
    page.getByRole("heading", { name: "Add Multiple Components" }),
  ).toHaveAttribute("id", "add-multiple-components");

  await page.goto("/docs/guides/ai-integration");
  const content = page.locator("#nd-page");
  await expect(
    content.getByRole("link", { name: "MCP guide" }),
  ).toHaveAttribute("href", "/docs/guides/mcp");
  await expect(content.getByText("mcp init", { exact: false })).toHaveCount(0);
});
