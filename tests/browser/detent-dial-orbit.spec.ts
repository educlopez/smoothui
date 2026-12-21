import { expect, test } from "@playwright/test";

const URL = "/preview/detent-dial?embed=1";

test("the dial moves the same orbiting labels, and Escape discards a drag", async ({
  page,
}) => {
  await page.goto(URL);
  const control = page.getByRole("slider", { name: "Rotate mode dial" });
  const label = page.getByRole("button", { name: "Show product demos" });
  await expect(control).toHaveAttribute("aria-valuetext", "product demos");
  const transform = await label.evaluate(
    (node) => getComputedStyle(node).transform,
  );
  const bounds = await control.boundingBox();
  if (!bounds) {
    throw new Error("Missing rotary hit target");
  }
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  const radius = bounds.width * 0.32;
  const needle = control.locator("[data-detent-needle]");
  const needleAngle = () =>
    needle.evaluate((node) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
      return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    });
  const start = await needleAngle();
  const turn = async (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    await page.mouse.move(
      x + Math.sin(radians) * radius,
      y - Math.cos(radians) * radius,
      { steps: 6 },
    );
    await expect
      .poll(async () => Math.abs((await needleAngle()) - start - degrees))
      .toBeLessThan(3);
  };
  await page.mouse.move(x, y - radius);
  await page.mouse.down();
  await turn(10);
  await expect(control).toHaveAttribute("aria-valuetext", "product demos");
  await expect(label).not.toHaveCSS("transform", transform);
  await turn(38);
  await expect(control).toHaveAttribute("aria-valuetext", "release notes");
  await turn(15);
  await expect(control).toHaveAttribute("aria-valuetext", "product demos");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(control).toHaveAttribute("aria-valuetext", "product demos");
  await expect(label).toHaveCSS("transform", transform);

  await control.press("ArrowRight");
  await expect(control).toHaveAttribute("aria-valuetext", "release notes");
  await expect(
    page.getByRole("heading", { name: "Make room for release notes" }),
  ).toHaveCount(1);
});

test.describe("touch and reduced motion", () => {
  test.use({
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { height: 720, width: 375 },
  });

  test("one tap advances the aligned label without overflowing", async ({
    page,
  }) => {
    await page.goto(URL);
    const control = page.getByRole("slider", { name: "Rotate mode dial" });
    await expect(control).toHaveAttribute("aria-valuetext", "product demos");
    await control.tap();
    await expect(control).toHaveAttribute("aria-valuetext", "release notes");
    await expect(
      page.getByRole("button", { name: "Show release notes" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  });
});
