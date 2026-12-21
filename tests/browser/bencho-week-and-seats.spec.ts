import { expect, test } from "@playwright/test";

test("week rail previews the next week before committing its month", async ({
  page,
}) => {
  await page.goto("/preview/week-rail");
  const rail = page.locator("[data-week-rail]");
  await expect(rail).toHaveAttribute("data-week", "0");
  const box = await rail.boundingBox();
  if (!box) {
    throw new Error("Missing week rail");
  }
  await page.mouse.move(box.x + box.width * 0.8, box.y + 24);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + 24, { steps: 12 });
  await expect(rail).toHaveAttribute("data-week", "0");
  await expect
    .poll(() =>
      rail
        .locator(":scope > div")
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .not.toBe("none");
  await page.mouse.up();
  await expect(rail).toHaveAttribute("data-week", "1");
  await expect(page.getByText("November 2026")).toHaveCount(1);
  await rail.focus();
  await rail.press("ArrowLeft");
  await expect(rail).toHaveAttribute("data-week", "0");
  await expect(page.getByText("October 2026")).toHaveCount(1);
});

test("seat drag previews then commits, the camera pans and restores the map", async ({
  page,
}) => {
  await page.goto("/preview/seat-sightline");
  const demo = page.locator("[data-seat-sightline]");
  const summary = page.locator("[data-reservation-summary]");
  await expect(summary).toContainText("Row G · Seats 9–10");
  const source = await page.locator('[data-seat="G9"]').boundingBox();
  const destination = await page.locator('[data-seat="E5"]').boundingBox();
  if (!(source && destination)) {
    throw new Error("Missing seat pair");
  }
  const drag = async () => {
    await page.mouse.move(
      source.x + source.width / 2,
      source.y + source.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      destination.x + destination.width / 2,
      destination.y + destination.height / 2,
      { steps: 14 },
    );
  };
  await drag();
  await expect(page.getByText("Row E · 5–6", { exact: true })).toBeVisible();
  await expect(summary).toContainText("Row G · Seats 9–10");
  await page.mouse.move(1, 1, { steps: 4 });
  await page.mouse.up();
  await expect(summary).toContainText("Row G · Seats 9–10");
  await drag();
  await page.mouse.up();
  await expect(summary).toContainText("Row E · Seats 5–6");

  await page.getByRole("button", { exact: true, name: "Preview" }).click();
  await expect(demo).toHaveAttribute("data-mode", "preview");
  await expect(page.locator("[data-cinema-frame]")).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-sightline-row]")).toHaveCSS("opacity", "1");
  await expect(
    page.getByRole("button", { exact: true, name: "Seats" }),
  ).toBeVisible();
  const view = page.locator("[data-auditorium-view]");
  await view.focus();
  const canvas = page.locator("canvas");
  const still = await canvas.screenshot();
  await view.press("ArrowLeft");
  await expect
    .poll(async () => (await canvas.screenshot()).equals(still))
    .toBe(false);
  const panned = await canvas.screenshot();
  const rectangle = await view.boundingBox();
  if (!rectangle) {
    throw new Error("Missing auditorium view");
  }
  await page.mouse.move(rectangle.x + rectangle.width / 2, rectangle.y + 110);
  await page.mouse.down();
  await page.mouse.move(
    rectangle.x + rectangle.width / 2 + 95,
    rectangle.y + 110,
    { steps: 10 },
  );
  await page.mouse.up();
  await expect
    .poll(async () => (await canvas.screenshot()).equals(panned))
    .toBe(false);

  await page.getByRole("button", { exact: true, name: "Seats" }).click();
  await expect(page.locator("[data-cinema-frame]")).toHaveCSS("opacity", "0");
  await expect(summary).toContainText("Row E · Seats 5–6");
  await expect(page.locator('[data-seat="E5"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("mobile reduced motion changes the view without losing the selection", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ height: 750, width: 375 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/preview/seat-sightline");
  const view = page.getByRole("button", { exact: true, name: "Preview" });
  await view.click();
  await expect(page.locator("[data-cinema-frame]")).toHaveCSS("opacity", "1");
  const seats = page.getByRole("button", { exact: true, name: "Seats" });
  await seats.click();
  await expect(page.locator("[data-cinema-frame]")).toHaveCSS("opacity", "0");
  await expect(page.locator("[data-reservation-summary]")).toContainText(
    "Row G · Seats 9–10",
  );
  await page.goto("/preview/week-rail");
  await page.locator("[data-week-rail]").press("ArrowRight");
  await expect(page.getByText("November 2026")).toHaveCount(1);
  expect(pageErrors).toEqual([]);
});

test("the sightline remains interactive without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (
      ...args: Parameters<typeof getContext>
    ) {
      if (args[0] === "webgl2") {
        return null;
      }
      return Reflect.apply(getContext, this, args);
    } as typeof getContext;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/seat-sightline");
  await page.getByRole("button", { exact: true, name: "Preview" }).click();
  const canvas = page.locator('[data-cinema-renderer="canvas2d"]');
  await expect
    .poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width))
    .toBeGreaterThan(300);
  const initial = await canvas.screenshot();
  await page.locator("[data-auditorium-view]").press("ArrowRight");
  await expect
    .poll(async () => (await canvas.screenshot()).equals(initial))
    .toBe(false);
  await page.getByRole("button", { exact: true, name: "Seats" }).click();
  await expect(page.locator("[data-reservation-summary]")).toContainText(
    "Row G · Seats 9–10",
  );
});
