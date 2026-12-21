import { expect, test } from "@playwright/test";

test.describe("Legacy mobile previews", () => {
  test.use({
    colorScheme: "dark",
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { height: 720, width: 375 },
  });

  test("opens context breakdown on the first touch and closes on Escape", async ({
    page,
  }) => {
    await page.goto("/preview/ai-context-meter?embed=1");
    const trigger = page.getByRole("button", { name: /^Context window/ });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("keeps all material finishes and the gauge level without WebGL", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const { getContext } = HTMLCanvasElement.prototype;
      const blocked = new Set(["experimental-webgl", "webgl", "webgl2"]);
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        configurable: true,
        value(this: HTMLCanvasElement, type: string, options?: unknown) {
          return blocked.has(type)
            ? null
            : Reflect.apply(getContext, this, [type, options]);
        },
      });
    });

    await page.goto("/preview/element-flow?embed=1");
    await page.getByRole("button", { name: "Options" }).tap();
    const material = page.getByRole("combobox", { name: "Element" });
    const still = page.locator("span:has(+ canvas[data-renderer=fallback])");
    const finishes = new Set<string>();
    for (const option of ["water", "fire", "earth", "air"]) {
      await material.click();
      await page.getByRole("option", { exact: true, name: option }).click();
      const image = await still.evaluate(
        (element) => getComputedStyle(element).backgroundImage,
      );
      expect(image).toContain("data:image/webp");
      finishes.add(image);
    }
    expect(finishes.size).toBe(4);

    await page.goto("/preview/tidal-gauge?embed=1");
    await page.getByRole("button", { name: "Options" }).tap();
    const level = page.getByRole("slider", { name: "Level" });
    const gauge = page.getByRole("progressbar", { name: "Water level" });
    await level.press("Home");
    await expect(gauge).toHaveAttribute("aria-valuenow", "0");
    await expect(still).toHaveCSS("clip-path", /^inset\(100%/);
    await level.press("End");
    await expect(gauge).toHaveAttribute("aria-valuenow", "100");
    await expect(still).toHaveCSS("clip-path", "none");
  });
});
