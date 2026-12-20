import { expect, type Page } from "@playwright/test";

const CIRCLE_CLIP = /^circle\(/;

export async function assertAgentFace(page: Page) {
  await expect(page.locator("[data-siri-orb-clip]").first()).toHaveCSS(
    "clip-path",
    CIRCLE_CLIP,
  );
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator(".sui-agent-orb-face-eyes rect")).toHaveCount(2);
}

export async function assertAgentTurn(page: Page) {
  await page.clock.install();
  const scene = page.locator(".sui-agent-orb-face");
  await page.getByRole("button", { name: "Play agent turn" }).press("Enter");
  await page.clock.runFor(50);
  await expect(scene).toHaveAttribute("data-pose", "listening");
  await page.clock.runFor(1400);
  await expect(scene).toHaveAttribute("data-pose", "thinking");
  await page.clock.runFor(1400);
  await expect(scene).toHaveAttribute("data-pose", "speaking");
  await expect(page.locator(".sui-agent-orb-cue-wave")).toBeVisible();
  await page.getByRole("button", { name: "Stop agent turn" }).press("Enter");
  await expect(scene).toHaveAttribute("data-pose", "idle");
}
