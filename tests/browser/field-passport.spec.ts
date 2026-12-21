import { expect, test } from "@playwright/test";

const URL = "/preview/field-passport";
const STAMP = "Lisbon departure";
const TIP = "Lisbon · Departure cleared";

test("the fore-edge previews, opens two hinges, and closes without relighting", async ({
  page,
}) => {
  await page.goto(URL);
  const scene = page.locator("[data-passport]");
  const toggle = scene.locator("[data-passport-toggle]");
  const glow = scene.locator("[data-passport-glow]");
  const cover = scene.locator("[data-passport-cover]");
  const leaf = scene.locator("[data-passport-leaf]");
  const angleComponent = (part: typeof cover) =>
    part.evaluate(
      (element) => new DOMMatrix(getComputedStyle(element).transform).m11,
    );

  await expect(toggle).toHaveText("Open");
  await expect(glow).toHaveCSS("opacity", "0");
  await expect(scene.getByRole("button", { name: STAMP })).toHaveCount(0);
  await toggle.hover();
  await expect(glow).not.toHaveCSS("opacity", "0");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect.poll(() => angleComponent(cover)).toBeLessThan(-0.9);
  await expect.poll(() => angleComponent(leaf)).toBeCloseTo(0, 1);

  const ticket = scene.locator("[data-passport-ticket]");
  const ticketInk = ticket.locator("[data-passport-ticket-ink]");
  const rest = await ticketInk.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  await ticket.hover();
  await expect(ticketInk).not.toHaveCSS("transform", rest);
  await scene.getByRole("button", { name: STAMP }).hover();
  await expect(page.getByText(TIP, { exact: true })).toBeVisible();

  await toggle.click();
  await expect(toggle).toHaveText("Open");
  await expect(page.getByText(TIP, { exact: true })).toBeHidden();
  await expect(glow).toHaveCSS("opacity", "0");
  await expect.poll(() => angleComponent(cover)).toBeCloseTo(1, 2);
  await toggle.press("Enter");
  await expect(toggle).toHaveText("Close");
  const stamp = scene.getByRole("button", { name: STAMP });
  await toggle.press("Tab");
  await expect(stamp).toBeFocused();
  await expect(page.getByText(TIP, { exact: true })).toBeVisible();
  await stamp.press("Escape");
  await expect(page.getByText(TIP, { exact: true })).toBeHidden();
  await expect(toggle).toHaveText("Close");
  await stamp.press("Escape");
  await expect(toggle).toHaveText("Open");
  await expect(toggle).toBeFocused();
});

test("the cover never slips behind the paper while closing", async ({
  page,
}) => {
  await page.goto(URL);
  const scene = page.locator("[data-passport]");
  const toggle = scene.locator("[data-passport-toggle]");
  const cover = scene.locator("[data-passport-cover]");
  await toggle.click();
  await expect
    .poll(() =>
      cover.evaluate(
        (element) => new DOMMatrix(getComputedStyle(element).transform).m11,
      ),
    )
    .toBeLessThan(-0.9);

  const frames = await toggle.evaluate((button) => {
    const section = button.closest("[data-passport]");
    const lid = section?.querySelector("[data-passport-cover]");
    const innerLeaf = section?.querySelector("[data-passport-leaf]");
    if (!(lid && innerLeaf && button instanceof HTMLButtonElement)) {
      throw new Error("Missing passport layers");
    }
    const pose = (element: Element) =>
      new DOMMatrix(getComputedStyle(element).transform);
    return new Promise<{ coverZ: number; leafZ: number; tilt: number }[]>(
      (resolve) => {
        const samples: { coverZ: number; leafZ: number; tilt: number }[] = [];
        const started = performance.now();
        const sample = (now: number) => {
          const front = pose(lid);
          const leaf = pose(innerLeaf);
          samples.push({ coverZ: front.m43, leafZ: leaf.m43, tilt: front.m13 });
          if (now - started < 650) {
            requestAnimationFrame(sample);
          } else {
            resolve(samples);
          }
        };
        button.click();
        requestAnimationFrame(sample);
      },
    );
  });
  expect(frames.length).toBeGreaterThan(10);
  expect(frames.every(({ tilt }) => tilt >= -0.0001)).toBe(true);
  expect(frames.at(-1)).toEqual({ coverZ: 2, leafZ: 1, tilt: 0 });
});

test.describe("touch and reduced motion", () => {
  test.use({ hasTouch: true, viewport: { height: 812, width: 375 } });

  test("opens at a narrow width, exposes stamps on tap, and closes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(URL);
    const toggle = page.locator("[data-passport-toggle]");
    await toggle.tap();
    await expect(toggle).toHaveText("Close");
    const transition = await page
      .locator("[data-passport-cover]")
      .evaluate((element) => getComputedStyle(element).transitionProperty);
    expect(transition).toBe("none");
    await page.getByRole("button", { name: STAMP }).tap();
    await expect(page.getByText(TIP, { exact: true })).toBeVisible();
    await toggle.tap();
    await expect(page.getByText(TIP, { exact: true })).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  });
});
