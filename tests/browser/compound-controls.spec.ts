import { expect, type Locator, test } from "@playwright/test";

// Measure resting border boxes, not an animated child's transformed rectangle.
const geometry = (node: Locator) =>
  node.evaluate((element) => {
    const css = getComputedStyle(element);
    return {
      background: css.backgroundColor,
      border: css.borderTopColor,
      height: css.height,
      radius: css.borderTopLeftRadius,
      shadow: css.boxShadow,
    };
  });

test("custom fields use the input frame and the badge inside it", async ({
  page,
}) => {
  await page.goto("/preview/input");
  const field = await geometry(page.locator('[data-slot="input"]').first());
  await page.goto("/preview/badge");
  const badge = await geometry(
    page.locator('[data-slot="badge"][data-variant=default]').first(),
  );
  await page.goto("/preview/animated-tags");
  const tray = page.locator('[data-slot="tag-field"]');
  await expect.poll(() => geometry(tray)).toEqual(field);
  const add = page.getByRole("button", { name: "Add react", exact: true });
  await add.press("Enter");
  const remove = page.getByRole("button", {
    name: "Remove react",
    exact: true,
  });
  await expect(remove).toBeFocused();
  await expect.poll(() => geometry(tray)).toEqual(field);
  await expect
    .poll(() => geometry(remove))
    .toMatchObject({
      background: badge.background,
      height: badge.height,
      radius: badge.radius,
    });
  await remove.press("Enter");
  await expect(add).toBeFocused();
  await expect.poll(() => geometry(tray)).toEqual(field);

  await page.setViewportSize({ width: 320, height: 780 });
  const options = page.locator("button[data-tag][data-selected=false]");
  const total = await options.count();
  for (let n = 0; n < total; n++) {
    await options.first().press("Enter");
  }
  await expect
    .poll(() => tray.evaluate((node) => node.clientHeight))
    .toBeGreaterThan(Number.parseFloat(field.height));
  expect(
    await tray.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBe(0);
});

test("custom actions retain the primary button frame in both themes", async ({
  page,
}) => {
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/preview/smooth-button");
    const { height, radius } = await geometry(
      page.getByRole("button", { name: "Get Started" }).first(),
    );
    for (const [slug, role] of [
      ["clip-corners-button", "button"],
      ["context-menu", "button"],
      ["combobox", "combobox"],
    ] as const) {
      await page.goto(`/preview/${slug}`);
      await expect(page.locator("html")).toHaveClass(new RegExp(mode));
      const trigger = page.getByRole("main").getByRole(role).first();
      await expect
        .poll(() => geometry(trigger), { message: slug })
        .toMatchObject({ height, radius });
    }
  }
});

test("quantity keeps its digits centered between the stepper buttons", async ({
  page,
}) => {
  await page.goto("/preview/digit-roll");
  const quantity = page.getByRole("spinbutton", { name: "Quantity" });
  const minus = page.getByRole("button", { name: "Decrease value" });
  const plus = page.getByRole("button", { name: "Increase value" });
  const centered = () =>
    quantity.evaluate((input) => {
      const frame = input.parentElement;
      const digits = input.previousElementSibling;
      if (!(frame && digits?.firstElementChild && digits.lastElementChild)) {
        return false;
      }
      const { left, right } = frame.getBoundingClientRect();
      const start = digits.firstElementChild.getBoundingClientRect().left;
      const end = digits.lastElementChild.getBoundingClientRect().right;
      const field = input.getBoundingClientRect();
      const [decrease, increase] = frame.querySelectorAll("button");
      return (
        decrease.getBoundingClientRect().right <= field.left &&
        increase.getBoundingClientRect().left >= field.right &&
        Math.abs(start + end - left - right) < 1
      );
    });
  await expect(quantity).toHaveValue("3");
  await expect.poll(centered).toBe(true);
  await minus.click();
  await expect(quantity).toHaveValue("2");
  await plus.click();
  await expect(quantity).toHaveValue("3");
  await page.setViewportSize({ width: 320, height: 720 });
  await quantity.press("End");
  await expect(quantity).toHaveValue("99");
  await expect(plus).toBeDisabled();
  await expect.poll(centered).toBe(true);
  await quantity.press("Home");
  await expect(minus).toBeDisabled();
});

test("morph toggle uses the switch track and thumb in both themes", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("theme", "system"));
  const surface = (node: Locator) =>
    node.evaluate((el) => {
      const { backgroundColor, height, width } = getComputedStyle(el);
      return { backgroundColor, height, width };
    });
  const sample = async (slug: string) => {
    await page.goto(`/preview/${slug}`);
    const toggle = page.getByRole("switch");
    const samples: Awaited<ReturnType<typeof surface>>[][] = [];
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await expect(page.locator("html")).toHaveClass(new RegExp(scheme));
      for (const checked of [false, true]) {
        await expect(toggle).toHaveAttribute("aria-checked", String(checked));
        const thumb = toggle.locator(
          '[data-morph-thumb], [data-slot="switch-thumb"]',
        );
        samples.push([await surface(toggle), await surface(thumb)]);
        await toggle.press("Space");
      }
    }
    return samples;
  };
  expect(await sample("morph-toggle")).toEqual(await sample("switch"));
});

test("segmented and nested inputs put the frame on the outside", async ({
  page,
}) => {
  await page.goto("/preview/input");
  const field = await geometry(page.locator('[data-slot="input"]').first());
  for (const [slug, selector] of [
    ["duration-picker", '[role="group"][aria-labelledby]'],
    ["digit-roll", "div:has(> input[role=spinbutton])"],
    ["scrub-value", "[data-scrub-surface]"],
    ["favicon-search", "input[role=combobox]"],
    ["auth-form", "input[type=email]"],
  ] as const) {
    await page.goto(`/preview/${slug}`);
    await expect
      .poll(() => geometry(page.locator(selector).first()), { message: slug })
      .toEqual(field);
  }
});
