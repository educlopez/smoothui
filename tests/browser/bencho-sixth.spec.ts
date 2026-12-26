import { expect, type Locator, test } from "@playwright/test";

const VALUE_NAME = /^Current value:/;

const center = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("Missing gesture surface");
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("validation paths and pixel options resolve independently of the trigger", async ({
  page,
}) => {
  await page.goto("/preview/field-trace");
  const submit = page.getByRole("button", { name: "Create project" });
  await expect(submit).toBeDisabled();
  await page.getByRole("button", { name: "Explains" }).click();
  const paths = page.locator("[data-trace-routes] path");
  await expect(paths).toHaveCount(2);
  await page.getByLabel("Email").fill("studio@example.com");
  await expect(paths).toHaveCount(1);
  await page.getByRole("checkbox", { name: "I agree to the terms" }).click();
  await expect(submit).toBeEnabled();

  await page.goto("/preview/pixel-cascade");
  const select = page.getByRole("combobox");
  await select.press("ArrowDown");
  await expect(select).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("option", { name: "Cobalt Haze" })).toBeVisible();
  await select.press("Enter");
  await expect(select).toContainText("Cobalt Haze");
  await expect(select).toHaveAttribute("aria-expanded", "false");
});

test("marquee stays provisional and the held stepper recenters", async ({
  page,
}) => {
  await page.goto("/preview/measure-lens");
  const inside = await center(page.locator('[data-measure-lens="panel"]'));
  await page.mouse.move(inside.x - 110, inside.y - 60);
  await page.mouse.down();
  await page.mouse.move(inside.x + 75, inside.y + 55, { steps: 8 });
  await expect(page.locator("[data-measure-window]")).toBeVisible();
  await page.mouse.up();
  await expect(page.locator("[data-measure-window]")).toHaveCount(0);

  await page.goto("/preview/stretch-stepper");
  const count = page.getByRole("button", { name: VALUE_NAME });
  const start = await center(count);
  const plus = await center(page.getByRole("button", { name: "Increase" }));
  await page.mouse.move(plus.x, plus.y);
  await page.mouse.down();
  await expect
    .poll(async () => (await center(count)).x)
    .toBeGreaterThan(start.x + 25);
  await expect
    .poll(async () => Number(await count.textContent()))
    .toBeGreaterThan(1);
  await page.mouse.up();
  await expect
    .poll(async () => Math.abs((await center(count)).x - start.x))
    .toBeLessThan(3);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y + 36, { steps: 10 });
  await expect
    .poll(async () => (await center(count)).y)
    .toBeGreaterThan(start.y + 25);
  const reset = page.getByRole("button", { name: "Reset to zero" });
  await expect(reset).toBeDisabled();
  await page.mouse.up();
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(count).toHaveAccessibleName("Current value: 0");
  await expect
    .poll(async () => Math.abs((await center(count)).y - start.y))
    .toBeLessThan(3);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 42, start.y, { steps: 8 });
  await expect
    .poll(async () => (await center(count)).x)
    .toBeGreaterThan(start.x + 30);
  await expect(count).toHaveAccessibleName("Current value: 0");
  await page.mouse.up();
  await expect(count).toHaveAccessibleName("Current value: 1");
  await expect
    .poll(async () => Math.abs((await center(count)).x - start.x))
    .toBeLessThan(3);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x - 42, start.y, { steps: 8 });
  await expect
    .poll(async () => (await center(count)).x)
    .toBeLessThan(start.x - 30);
  await page.mouse.up();
  await expect(count).toHaveAccessibleName("Current value: 0");
});

test("shared photo and invoice states return to the same keyboard anchor", async ({
  page,
}) => {
  await page.goto("/preview/photo-reflow");
  await page.getByRole("button", { exact: true, name: "Row" }).click();
  const tile = page.getByRole("button", { name: "Rose sandstone" });
  await tile.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tile).toBeFocused();

  await page.goto("/preview/invoice-pleat");
  const action = page.getByRole("button", { name: "Get invoice" });
  await action.click();
  await expect(page.getByRole("dialog")).toContainText("€25.00");
  await expect(page.locator("[data-invoice-face]")).toHaveCount(3);
  await expect
    .poll(async () =>
      page.locator("[data-invoice-face]").evaluateAll((nodes) => {
        const faces = Array.from(nodes)
          .map((node) => node.getBoundingClientRect())
          .sort((a, b) => a.top - b.top);
        const [top, middle, bottom] = faces;
        return top && middle && bottom
          ? Math.abs(top.bottom - middle.top) +
              Math.abs(middle.bottom - bottom.top)
          : Number.POSITIVE_INFINITY;
      }),
    )
    .toBeLessThan(2);
  await page.keyboard.press("Escape");
  await expect(action).toBeFocused();
});

test("the certificate roll travels right and reduced motion starts fully open", async ({
  page,
}) => {
  await page.goto("/preview/certificate-stack");
  await expect(
    page.getByRole("heading", { name: "Certificate of Completion" }),
  ).toBeAttached();
  const roll = page.locator("[data-certificate-roll]");
  const sheet = page.locator("[data-certificate-paper]");
  const horizontalOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await expect(
    page.locator('[data-certificate-state="settled"]'),
  ).toBeAttached();
  await page.getByRole("button", { exact: true, name: "Options" }).click();
  await page.getByRole("button", { exact: true, name: "Replay" }).click();
  await expect(
    page.locator('[data-certificate-state="unrolling"]'),
  ).toBeAttached();
  const first = await center(roll);
  const fixed = await center(sheet);
  await expect
    .poll(async () => (await center(roll)).x - first.x)
    .toBeGreaterThan(80);
  expect(await center(sheet)).toEqual(fixed);
  expect(await horizontalOverflow()).toBe(0);
  await expect(sheet).toHaveCSS("clip-path", "none");
  await expect(roll).toHaveCSS("opacity", "0");
  expect(await horizontalOverflow()).toBe(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(sheet).toHaveCSS("clip-path", "none");
  await expect(roll).toHaveCSS("opacity", "0");
});
