import { expect, type Locator, test } from "@playwright/test";

const center = async (target: Locator) => {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("Missing gesture surface");
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("the corner grip stays attached through drag, release and cancellation", async ({
  page,
}) => {
  await page.goto("/preview/liquid-grip");
  await page.waitForLoadState("networkidle");
  const field = page.getByRole("textbox", { name: "Message" });
  const grip = page.getByRole("button", { name: "Resize Message" });
  const old = await field.boundingBox();
  if (!old) {
    throw new Error("Missing textarea");
  }
  const point = await center(grip);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 14, point.y + 75, { steps: 10 });
  await expect
    .poll(async () => (await field.boundingBox())?.height)
    .toBe(old.height + 75);
  const corner = await center(grip);
  expect(corner.y - point.y).toBeCloseTo(75, 0);
  await page.mouse.up();
  await expect
    .poll(async () => (await field.boundingBox())?.width)
    .toBe(old.width);
  await grip.press("ArrowUp");
  await expect
    .poll(async () => (await field.boundingBox())?.height)
    .toBe(old.height + 59);
  const resized = await center(grip);
  await page.mouse.move(resized.x, resized.y);
  await page.mouse.down();
  await page.mouse.move(resized.x, resized.y + 40, { steps: 10 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect
    .poll(async () => (await field.boundingBox())?.height)
    .toBe(old.height + 59);
});

test("bow slider has a separate ghost target and lands back on the rail", async ({
  page,
}) => {
  await page.goto("/preview/bow-slider");
  const slider = page.getByRole("slider", { name: "Intensity" });
  const rail = await slider.boundingBox();
  if (!rail) {
    throw new Error("Missing rail");
  }
  const centerY = rail.y + rail.height / 2;
  const marker = page.locator("[data-bow-marker]");
  const y = async () => Number(await marker.getAttribute("cy"));
  await page.mouse.move(rail.x + rail.width * 0.31, centerY);
  await page.mouse.down();
  await page.mouse.move(rail.x + rail.width * 0.64, centerY + 68, {
    steps: 14,
  });
  await expect.poll(y).toBeGreaterThan(108);
  const value = Number(await slider.inputValue());
  const markerX = Number(await marker.getAttribute("cx"));
  expect(22 + value * 3.56).toBeGreaterThan(markerX + 12);
  const samples = page.evaluate(async () => {
    const result: number[] = [];
    for (let frame = 0; frame < 60; frame++) {
      // biome-ignore lint/performance/noAwaitInLoops: collect consecutive animation frames.
      await new Promise(requestAnimationFrame);
      const knob = document.querySelector("[data-bow-marker]");
      const corner = document
        .querySelector("[data-bow-track]")
        ?.getAttribute("d")
        ?.split("L")[1]
        ?.trim()
        .split(" ");
      const hinge = Number(corner?.[0]);
      const bend = Number(corner?.[1]) - 90;
      const x = Number(knob?.getAttribute("cx"));
      const height = Number(knob?.getAttribute("cy"));
      const ratio =
        x <= hinge
          ? (x - 22) / Math.max(1, hinge - 22)
          : (378 - x) / Math.max(1, 378 - hinge);
      result.push(90 + bend * Math.max(0, Math.min(1, ratio)) - height);
    }
    return result;
  });
  await page.mouse.up();
  await expect.poll(y, { intervals: [20, 35, 40] }).toBeLessThan(88);
  const clearance = await samples;
  expect(Math.min(...clearance)).toBeGreaterThanOrEqual(-1);
  const launch = clearance.findIndex((distance) => distance > 14);
  const landing = clearance.findIndex(
    (distance, index) => index > launch && distance < 2,
  );
  expect(launch).toBeGreaterThanOrEqual(0);
  expect(landing).toBeGreaterThan(launch);
  expect(clearance.slice(landing).some((distance) => distance > 2)).toBe(true);
  await expect.poll(y).toBe(90);
  const settledX = Number(await marker.getAttribute("cx"));
  expect(settledX).toBeCloseTo(22 + value * 3.56, 1);
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue(String(value - 1));
});

test("the same document travels through four mounted folder levels", async ({
  page,
}) => {
  await page.goto("/preview/folder-cascade");
  const source = await center(
    page.getByRole("button", { name: "Move December.pdf" }),
  );
  await page.mouse.move(source.x, source.y);
  await page.mouse.down();
  const route = ["Open Projects", "Studio", "2026", "Invoices"];
  for (const [index, name] of route.entries()) {
    // biome-ignore lint/performance/noAwaitInLoops: each target opens the next level.
    const node = await center(page.getByRole("button", { exact: true, name }));
    await page.mouse.move(node.x, node.y, { steps: 12 });
    await expect(page.locator("[data-folder-level]")).toHaveCount(index + 1);
  }
  await page.mouse.up();
  await expect(
    page.getByRole("status").filter({ hasText: "December.pdf moved" }),
  ).toContainText("Projects / Studio / 2026 / Invoices");
  await expect(page.locator("[data-folder-level]")).toHaveCount(0);
});

test("route and progression previews hydrate in reduced motion", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ height: 660, width: 375 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/preview/route-matrix");
  await page.getByRole("button", { name: "Quality" }).click();
  await expect(page.getByText("$0.0089")).toBeVisible();
  await expect(page.locator("animateMotion")).toHaveCount(0);
  await page.goto("/preview/assembly-loader");
  await expect(
    page.getByRole("status").filter({ hasText: "Assembling ideas" }),
  ).toHaveCount(1);
  await page.goto("/preview/ripple-mesh");
  const mesh = page.locator("[data-ripple-mesh]");
  await expect(mesh.locator("figcaption")).toHaveText("Wave height 00 px");
  await expect(mesh.getByRole("status")).toHaveCount(0);
  await page.goto("/preview/hinged-photo");
  await page.getByRole("button", { name: "Open photo" }).click();
  await expect(
    page.getByRole("button", { name: "Close photo" }),
  ).toHaveAttribute("aria-expanded", "true");
  expect(errors).toEqual([]);
});

test("the hinged leaf scrubs in both directions and returns after a cancelled close", async ({
  page,
}) => {
  await page.goto("/preview/hinged-photo");
  const frame = page.locator("[data-hinged-photo]");
  const leaf = page.locator("[data-hinged-leaf]");
  const cover = page.locator('[data-hinged-grab="cover"]');
  const start = await center(cover);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x - 72, start.y, { steps: 10 });
  await expect(leaf).toHaveAttribute(
    "style",
    /rotateY\(-[56789]\d|rotateY\(-1[012]\d/,
  );
  await expect(frame).toHaveAttribute("aria-expanded", "false");
  await page.mouse.move(start.x - 122, start.y, { steps: 7 });
  await page.mouse.up();
  await expect(frame).toHaveAttribute("aria-expanded", "true");
  await expect(leaf).toHaveAttribute("style", /rotateY\(-180deg\)/);
  const inside = await center(page.locator('[data-hinged-grab="inner"]'));
  await page.mouse.move(inside.x, inside.y);
  await page.mouse.down();
  await page.mouse.move(inside.x + 47, inside.y, { steps: 10 });
  await expect(leaf).not.toHaveAttribute("style", /rotateY\(-180deg\)/);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(leaf).toHaveAttribute("style", /rotateY\(-180deg\)/);
  await page.mouse.move(inside.x, inside.y);
  await page.mouse.down();
  await page.mouse.move(inside.x + 132, inside.y, { steps: 12 });
  await page.mouse.up();
  await expect(frame).toHaveAttribute("aria-expanded", "false");
  await expect(leaf).toHaveAttribute(
    "style",
    /transform: none|rotateY\(0deg\)/,
  );
});

test("the notch passes through intermediate shapes and the loader mixes real brick footprints", async ({
  page,
}) => {
  await page.goto("/preview/notched-option");
  await page.waitForLoadState("networkidle");
  const checkbox = page.getByRole("checkbox");
  const border = page.locator("[data-notch-outline] path").first();
  const checked = await border.getAttribute("d");
  await checkbox.press("Space");
  await page.waitForTimeout(70);
  const mid = await border.getAttribute("d");
  await page.waitForTimeout(550);
  const unchecked = await border.getAttribute("d");
  expect(mid).not.toBe(checked);
  expect(mid).not.toBe(unchecked);
  await checkbox.press("Space");
  await expect(checkbox).toBeChecked();
  await expect.poll(() => border.getAttribute("d")).toBe(checked);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/assembly-loader");
  await expect(page.locator('[data-stud-count="2"]')).toHaveCount(2);
  await expect(page.locator('[data-stud-count="4"]')).toHaveCount(2);
});
