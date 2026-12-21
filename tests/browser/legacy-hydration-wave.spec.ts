import { expect, test } from "@playwright/test";

const HYDRATION_ERROR = /hydrat|server rendered HTML/i;

test.describe("Legacy previews hydrate with reduced motion and a dark theme", () => {
  test.use({
    colorScheme: "dark",
    reducedMotion: "reduce",
    viewport: { height: 720, width: 375 },
  });

  for (const slug of [
    "blur-out-up",
    "fade-through",
    "time-machine-stack",
    "svg-draw-on-scroll",
    "ai-message",
    "shader-tint",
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
