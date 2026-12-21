import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`landing uses approved decorative backgrounds at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    for (const name of ["apricot-veil", "aurora-curtain"]) {
      const material = page
        .locator(`[data-landing-material="${name}"]`)
        .first();
      await material.scrollIntoViewIfNeeded();
      await expect(material).toBeVisible();
      await expect(material).toHaveAttribute("aria-hidden", "true");
      await expect(material.locator("img")).toHaveCount(0);
    }
    // Copy lives on an opaque neutral caption, separate from undimmed artwork.
    const contrasts = await page
      .locator("[data-lead-caption], [data-uicraft-copy]")
      .evaluateAll((copies) =>
        copies.map((copy) => {
          const canvas = document.createElement("canvas");
          canvas.width = 1;
          canvas.height = 1;
          const context = canvas.getContext("2d");
          const description = copy.querySelector("p");
          if (!(context && description)) {
            throw new Error("Missing contrast measurement context");
          }
          const luminance = (channels: Uint8ClampedArray) => {
            const linear = Array.from(channels.slice(0, 3), (channel) => {
              const value = channel / 255;
              return value <= 0.040_45
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            });
            return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
          };
          context.fillStyle = "white";
          context.fillRect(0, 0, 1, 1);
          context.fillStyle = getComputedStyle(copy).backgroundColor;
          context.fillRect(0, 0, 1, 1);
          const background = luminance(context.getImageData(0, 0, 1, 1).data);
          context.fillStyle = getComputedStyle(description).color;
          context.fillRect(0, 0, 1, 1);
          const foreground = luminance(context.getImageData(0, 0, 1, 1).data);
          return (
            (Math.max(foreground, background) + 0.05) /
            (Math.min(foreground, background) + 0.05)
          );
        }),
      );
    expect(contrasts).toHaveLength(2);
    for (const contrast of contrasts) {
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    }
    const community = page.getByRole("heading", {
      name: "SmoothUI out in the wild.",
    });
    await expect(community).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Next testimonials" }),
    ).toHaveCount(0);
    await page.goto("/blocks/preview/testimonials-4");
    const carousel = page.getByRole("button", { name: "Next testimonials" });
    await expect(carousel).toBeVisible();
    await carousel.click();
    await expect(page.getByRole("status")).toHaveText("2 / 2");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
