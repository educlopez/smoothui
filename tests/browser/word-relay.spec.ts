import { expect, test } from "@playwright/test";

const URL = "/preview/word-relay";
const BUTTON = "Send faster to confidence";
const BEADS = "[data-relay-bead]";

const readBeads = (scene: import("@playwright/test").Locator) =>
  scene
    .locator(BEADS)
    .evaluateAll((beads) =>
      beads.map((bead) => [bead.getAttribute("cx"), bead.getAttribute("cy")]),
    );

test("activation transfers the word without shifting either line", async ({
  page,
}) => {
  await page.goto(URL);
  const scene = page.locator("[data-relay-phase]");
  const button = scene.getByRole("button", { name: BUTTON });
  const target = scene.locator("[data-relay-destination]");
  await expect(scene.locator("svg path")).toBeVisible();
  await expect(scene.locator(BEADS)).toHaveCount(4);
  const start = await target.boundingBox();

  await button.focus();
  await button.press("Enter");
  await expect(scene).toHaveAttribute("data-relay-phase", "landed");
  await expect(scene.getByRole("status")).toHaveText(
    "faster reached confidence.",
  );
  await expect(target).toHaveAttribute("data-near", "true");
  await expect(scene).toHaveAttribute("data-relay-phase", "idle");
  expect(await target.boundingBox()).toEqual(start);
});

test("a missed drag rebounds; a drag into the destination lands", async ({
  page,
}) => {
  await page.goto(URL);
  const scene = page.locator("[data-relay-phase]");
  const button = scene.getByRole("button", { name: BUTTON });
  const target = scene.locator("[data-relay-destination]");
  const ink = scene.locator("[data-relay-ink]");
  await expect(ink).toHaveCSS("filter", "none");
  const initial = await button.boundingBox();
  const destination = await target.boundingBox();
  if (!(initial && destination)) {
    throw new Error("Missing relay endpoints");
  }
  const x = initial.x + initial.width / 2;
  const y = initial.y + initial.height / 2;
  await expect(scene.locator(BEADS).first()).toHaveAttribute("cx", /\d/);
  const restingBeads = await readBeads(scene);
  await page.waitForTimeout(170);
  expect(await readBeads(scene)).toEqual(restingBeads);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 100, y, { steps: 8 });
  await expect(scene).toHaveAttribute("data-relay-phase", "drag");
  await expect(target).toHaveAttribute("data-near", "false");
  await page.waitForTimeout(220);
  await expect(ink).toHaveCSS("filter", /^url\(/);
  await expect
    .poll(() =>
      ink
        .locator("feDisplacementMap")
        .evaluateAll((filters) =>
          Math.max(
            ...filters.map((filter) =>
              Math.abs(Number(filter.getAttribute("scale"))),
            ),
          ),
        ),
    )
    .toBeGreaterThan(8);
  expect(await readBeads(scene)).toEqual(restingBeads);
  await page.mouse.up();
  await expect(scene).toHaveAttribute("data-relay-phase", "return");
  await expect.poll(() => readBeads(scene)).not.toEqual(restingBeads);
  await expect(target).toHaveAttribute("data-near", "true");
  await expect(scene).toHaveAttribute("data-relay-phase", "idle");
  await expect(ink).toHaveCSS("filter", "none");

  const dx = destination.x + destination.width / 2 - x;
  const dy = destination.y + destination.height / 2 - y;
  const determinant = 0.8 * 0.685 - 0.265 * 0.24;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(
    x + (0.685 * dx - 0.24 * dy) / determinant,
    y + (0.8 * dy - 0.265 * dx) / determinant,
    { steps: 12 },
  );
  await expect(target).toHaveAttribute("data-near", "false");
  await page.mouse.up();
  await expect(scene).toHaveAttribute("data-relay-phase", "landed");
  await expect(scene).toHaveAttribute("data-relay-phase", "idle");
});

test.describe("touch and reduced motion", () => {
  test.use({ hasTouch: true, viewport: { height: 812, width: 375 } });

  test("tap lands without a flight or moving route beads", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(URL);
    const scene = page.locator("[data-relay-phase]");
    const button = scene.getByRole("button", { name: BUTTON });
    await expect(scene.locator(BEADS)).toHaveCount(0);
    await button.tap();
    await expect(scene).toHaveAttribute("data-relay-phase", "landed");
    await expect(scene).toHaveAttribute("data-relay-phase", "idle");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  });
});
