import { expect, test } from "@playwright/test";

const BLOCKS_CARD = /^Blocks/;
const BLOCK_PREVIEW_LINK = /^\/docs\/blocks\/.+#.+$/;
const LIVE_PREVIEW_LINK = /^\/blocks\/preview\/[a-z0-9-]+$/;
const LIVE_PREVIEW = /^Open live preview of /;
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
        (galleryBox?.width ?? 0) * (viewport.width === 390 ? 0.95 : 0.45),
      );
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
