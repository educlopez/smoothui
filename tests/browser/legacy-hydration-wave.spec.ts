import { expect, test } from "@playwright/test";

const HYDRATION_ERROR = /hydrat|server rendered HTML/i;

test.describe("Legacy previews hydrate with reduced motion and a dark theme", () => {
  test.use({
    colorScheme: "dark",
    contextOptions: { reducedMotion: "reduce" },
    viewport: { height: 720, width: 375 },
  });

  for (const slug of [
    "blur-out-up",
    "fade-through",
    "time-machine-stack",
    "svg-draw-on-scroll",
    "ai-message",
    "shader-tint",
    "auth-form",
    "product-card",
    "choropleth-chart",
    "funnel-chart",
    "sparkline",
    "morph-surface",
    "tabs",
    "emoji-reaction",
    "pagination",
    "swap-panel",
  ]) {
    test(slug, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (
          message.type() === "error" &&
          HYDRATION_ERROR.test(message.text())
        ) {
          errors.push(message.text());
        }
      });

      await page.goto(`/preview/${slug}?embed=1`);
      await expect(page.locator("[data-live-demo-preview]")).toBeVisible();
      await page.waitForLoadState("networkidle");
      if (slug === "shader-tint") {
        await expect(page.locator("canvas").last()).toHaveCSS(
          "mix-blend-mode",
          "darken",
        );
      }
      expect(errors).toEqual([]);
    });
  }
});

test("idle canvases repaint their ink when the theme changes", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("theme", "system"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const slug of ["particle-atlas", "pixel-flow-field"]) {
    await page.goto(`/preview/${slug}`);
    const canvas = page.locator("canvas").first();
    const ink = () =>
      canvas.evaluate((el) => {
        const ctx =
          el instanceof HTMLCanvasElement ? el.getContext("2d") : null;
        if (!ctx) {
          throw new Error("Missing canvas context");
        }
        const { data } = ctx.getImageData(
          0,
          0,
          ctx.canvas.width,
          ctx.canvas.height,
        );
        let score = 0;
        // Ignore the translucent field. Compare the bright and dark ink.
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] >= 120) {
            score += data[i + 1] > 128 ? 1 : -1;
          }
        }
        return Math.sign(score);
      });
    for (const colorScheme of ["dark", "light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect
        .poll(ink, { message: slug })
        .toBe(colorScheme === "dark" ? 1 : -1);
    }
  }
});

test.describe("percentage formatting across locales", () => {
  test.use({ locale: "es-ES" });
  for (const slug of ["meter", "progress"]) {
    test(`${slug} hydrates with the same percentage as the server`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`/preview/${slug}`);
      await expect(
        page.locator(`[data-slot="${slug}-value"]`).first(),
      ).toHaveText(/^\d+%$/);
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });
  }
});

test("the readable server render still gives way to the authored entrance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const stopAt = performance.now() + 8000;
    const sample = () => {
      if (performance.now() > stopAt) {
        return;
      }
      const stage = document.querySelector("[data-live-demo-preview]");
      const layers = stage?.querySelectorAll('span[style*="opacity"]') ?? [];
      for (const layer of layers) {
        const opacity = Number(getComputedStyle(layer).opacity);
        if (opacity > 0.02 && opacity < 0.98) {
          stage?.setAttribute("data-observed-entrance", "true");
          return;
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto("/preview/blur-out-up?embed=1");

  await expect(page.locator("[data-live-demo-preview]")).toHaveAttribute(
    "data-observed-entrance",
    "true",
  );
});
