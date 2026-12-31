import { expect, type Locator, test } from "@playwright/test";

const center = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("Missing gesture surface");
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("Bencho next batch preserves preview, commit and anchored surfaces", async ({
  page,
}) => {
  test.setTimeout(98_000);
  page.setDefaultTimeout(4000);
  // The dev server compiles the preview route on its first visit.
  page.setDefaultNavigationTimeout(30_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const open = async (slug: string) => {
    const response = await page.goto(`/preview/${slug}`);
    expect(response?.ok()).toBe(true);
  };

  await open("cite-deck");
  const cite = page.locator('[data-cite-chip="0"]');
  const citeBefore = await cite.boundingBox();
  await cite.hover();
  await expect(
    page.getByText("Image file type and format guide", { exact: true }),
  ).toBeVisible();
  expect(await cite.boundingBox()).toEqual(citeBefore);
  await cite.click();
  await page.getByRole("button", { name: "Next source" }).click();
  await expect(
    page.getByText("Image performance", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cite).toHaveAttribute("aria-expanded", "false");

  await open("phase-ledger");
  const chart = page.locator("[data-phase-plot]");
  const plotBefore = await chart.boundingBox();
  await page.getByRole("button", { exact: true, name: "Month" }).click();
  await expect(page.locator("[data-phase-range]")).toHaveAttribute(
    "data-phase-range",
    "month",
  );
  await chart.hover();
  await expect(chart.getByRole("status")).toContainText("asleep");
  expect(await chart.boundingBox()).toEqual(plotBefore);

  await open("pocket-cards");
  const sleeve = page.getByRole("region", { name: "Wallet" });
  await sleeve.hover({ position: { x: 10, y: 31 } });
  const reserve = page.locator('[data-pocket-card="reserve"]');
  await reserve.hover({ position: { x: 50, y: 7 } });
  await expect(reserve).toHaveAttribute("aria-expanded", "true");
  await page.mouse.move(8, 8);
  await expect(reserve).toHaveAttribute("aria-expanded", "false");

  await open("soft-dock");
  await page.getByRole("button", { name: "Work" }).hover();
  await expect(page.getByText("Work", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Contact" }).hover();
  await expect(page.getByText("Contact", { exact: true })).toBeVisible();
  const dock = page.getByRole("navigation", { name: "Quick navigation" });
  const start = await center(dock.getByRole("button", { name: "Home" }));
  const end = await center(dock.getByRole("button", { name: "About" }));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const midway = start.x + (end.x - start.x) * 0.275;
  await page.mouse.move(midway, start.y, { steps: 12 });
  await expect(dock).toHaveAttribute("data-soft-dock-dragging", "true");
  await expect
    .poll(async () =>
      Math.abs(
        (await center(dock.locator("[data-soft-dock-thumb]"))).x - midway,
      ),
    )
    .toBeLessThan(3);
  const about = dock.getByRole("button", { name: "About" });
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await expect(about).not.toHaveAttribute("aria-current", "page");
  await page.mouse.up();
  await expect(about).toHaveAttribute("aria-current", "page");

  await open("transfer-dial");
  await page.getByRole("button", { name: "Start download" }).click();
  const transfer = page.locator("[data-transfer-state]");
  await expect(transfer).toHaveAttribute("data-transfer-state", "running");
  await page.getByRole("button", { name: "Cancel download" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await page.getByRole("button", { name: "Start download" }).click();
  await expect(transfer).toHaveAttribute("data-transfer-state", "done", {
    timeout: 6500,
  });

  await open("flow-hint");
  const rail = page.getByRole("navigation", { name: "Workspace" });
  const railBefore = await rail.boundingBox();
  await expect
    .poll(() =>
      rail
        .locator("[data-flow-hint-avatar]")
        .evaluate(
          (node) =>
            node instanceof HTMLImageElement &&
            node.complete &&
            node.naturalWidth > 0,
        ),
    )
    .toBe(true);
  await rail.getByRole("button", { name: "Today" }).hover();
  const todayHint = rail.locator('[data-flow-hint-label="Today"]');
  await expect(todayHint).toBeVisible();
  const initialWidth = (await todayHint.boundingBox())?.width ?? 0;
  await rail.getByRole("button", { name: "Project calendar" }).hover();
  const longHint = rail.locator('[data-flow-hint-label="Project calendar"]');
  await expect
    .poll(async () => (await longHint.boundingBox())?.width ?? 0)
    .toBeGreaterThan(initialWidth + 26);
  await rail.getByRole("button", { name: "Settings" }).hover();
  await expect(rail.locator('[data-flow-hint-label="Settings"]')).toBeVisible();
  expect(await rail.boundingBox()).toEqual(railBefore);

  await open("spectral-pass");
  const card = page.locator("[data-spectral-busy]");
  const portrait = page.locator("[data-spectral-portrait]");
  await expect(portrait).toHaveAttribute(
    "src",
    /examples\/people\/zara-ndiaye\.webp$/,
  );
  await expect
    .poll(() =>
      portrait.evaluate(
        (node) =>
          node instanceof HTMLImageElement &&
          node.complete &&
          node.naturalWidth > 0,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Jun" }).click();
  await expect(card).toHaveAttribute("data-spectral-busy", "true");
  await expect(page.locator('[data-spectral-sleeve="covered"]')).toBeVisible();
  await expect(page.locator("[data-spectral-member]")).toHaveText("Jun Park");
  await expect(portrait).toHaveAttribute(
    "src",
    /examples\/people\/jun-park\.webp$/,
  );
  await expect(card).toHaveAttribute("data-spectral-busy", "false");

  await open("undo-row");
  const remove = page.getByRole("button", { name: "Delete Contact sheet.png" });
  await remove.click();
  await expect(page.getByRole("status")).toContainText(
    "Contact sheet.png deleted",
  );
  await page.getByRole("button", { exact: true, name: "Undo" }).click();
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(page.locator('[data-recent-file="proof"]')).toHaveCount(0, {
    timeout: 5600,
  });

  await open("detent-dial");
  const grip = page.getByRole("slider", { name: "Rotate mode dial" });
  const pos = await center(grip);
  await page.mouse.move(pos.x, pos.y - 19);
  await page.mouse.down();
  await page.mouse.move(pos.x + 19, pos.y, { steps: 16 });
  await expect(grip).toHaveAttribute("aria-valuetext", "design systems");
  await expect(
    page.getByRole("heading", { name: "Make room for product demos" }),
  ).toHaveCount(1);
  await page.mouse.up();
  await expect(
    page.getByRole("heading", { name: "Make room for design systems" }),
  ).toHaveCount(1);
  await expect(page.locator("[data-detent-mode]")).toHaveAttribute(
    "data-detent-mode",
    "design",
  );

  await open("ratio-frame");
  const wide = page.getByRole("button", { exact: true, name: "16:9" });
  await wide.hover();
  await expect(page.locator("[data-ratio-preview]")).toHaveAttribute(
    "data-ratio-preview",
    "1.778",
  );
  await expect(wide).toHaveAttribute("aria-pressed", "false");
  await wide.click();
  await expect(wide).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Lock aspect ratio" }).click();
  const height = page.getByRole("textbox", { name: "Height" });
  await height.fill("1000");
  await height.press("Enter");
  await expect(page.getByRole("textbox", { name: "Width" })).toHaveValue("800");
  await expect(page.locator("[data-ratio-preview]")).toHaveAttribute(
    "data-ratio-preview",
    "0.800",
  );

  await page.setViewportSize({ height: 720, width: 375 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  for (const slug of [
    "cite-deck",
    "phase-ledger",
    "pocket-cards",
    "soft-dock",
    "transfer-dial",
    "flow-hint",
    "spectral-pass",
    "undo-row",
    "detent-dial",
    "ratio-frame",
  ]) {
    await open(slug);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(376);
  }
  expect(errors).toEqual([]);
});
