import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`optional pattern stays behind interactive UI at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 1000, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const stage = page.locator('[data-vivid-stage="features"]');
    const pattern = stage.locator('[data-artwork-pattern="squares"]');
    await stage.scrollIntoViewIfNeeded();
    const veil = stage.locator('[data-landing-material="apricot-veil"]');
    await expect(veil).toBeVisible();
    await expect(veil).toHaveCSS("pointer-events", "none");
    await expect(pattern).toBeVisible();
    await expect(pattern).toHaveCSS("pointer-events", "none");
    await expect(pattern).toHaveAttribute("aria-hidden", "true");
    const link = stage
      .locator("..")
      .getByRole("link", { name: "Smooth animations" });
    await link.focus();
    await expect(link).toBeFocused();
    await stage
      .locator("..")
      .screenshot({ path: `/tmp/smoothui-pattern-features-${width}.png` });
    const ai = page.locator("[data-mcp-live-preview]");
    await ai.scrollIntoViewIfNeeded();
    const aurora = ai.locator('[data-landing-material="aurora-curtain"]');
    await expect(aurora).toHaveCSS("pointer-events", "none");
    await expect(aurora).toHaveCSS("opacity", "1");
    await expect(ai.getByRole("slider").first()).toBeVisible();
    await ai
      .locator("..")
      .screenshot({ path: `/tmp/smoothui-pattern-ai-aurora-${width}.png` });
  });
}
