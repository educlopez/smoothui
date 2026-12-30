import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  test.describe(`custom interactions in ${theme}`, () => {
    test.use({ colorScheme: theme, reducedMotion: "reduce" });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "system"));
    });

    test("the time zone field has one ring around the input and trigger", async ({
      page,
    }) => {
      await page.goto("/preview/responsive-combobox");
      const field = page.getByRole("combobox");
      const frame = field.locator("..");
      await expect(
        frame.getByRole("button", { name: /Show options/ }),
      ).toBeAttached();
      const shadow = () =>
        frame.evaluate((el) => getComputedStyle(el).boxShadow);
      const idle = await shadow();
      await page.keyboard.press("Tab");
      await expect(field).toBeFocused();
      await expect.poll(shadow).not.toBe(idle);
      await expect(field).toHaveCSS("box-shadow", "none");
    });

    test("scrub hints stay between the label and the changing digits", async ({
      page,
    }) => {
      await page.goto("/preview/scrub-value");
      const field = page.getByRole("spinbutton");
      const value = field.locator("[data-scrub-value]");
      const arrows = field.locator("[data-scrub-cursor]");
      await value.hover();
      await expect(arrows).toHaveCSS("opacity", "1");
      await expect(arrows).toHaveCSS(
        "color",
        await field.evaluate((el) => getComputedStyle(el).color),
      );
      const original = await value.innerText();
      await page.mouse.down();
      try {
        const bounds = await value.boundingBox();
        if (!bounds) {
          throw new Error("Missing scrub digits");
        }
        await page.mouse.move(bounds.x + 24, bounds.y + 8, { steps: 4 });
        await expect(value).not.toHaveText(original);
        const right = await arrows.evaluate(
          (el) => el.getBoundingClientRect().right,
        );
        expect(right).toBeLessThan(
          await value.evaluate((el) => el.getBoundingClientRect().left),
        );
        await page.keyboard.press("Escape");
        await expect(value).toHaveText(original);
      } finally {
        await page.mouse.up();
      }
    });

    test("Pixel Cascade cancels highlights, dismisses on Tab and commits clicks", async ({
      page,
    }) => {
      await page.goto("/preview/pixel-cascade");
      const field = page.getByRole("combobox");
      await field.press("ArrowDown");
      await expect(field).toHaveAttribute("aria-expanded", "true");
      await field.press("Escape");
      await field.click();
      const selected = page.getByRole("option", { selected: true });
      await expect(field).toHaveAttribute(
        "aria-activedescendant",
        await selected.evaluate((el) => el.id),
      );
      await field.press("Tab");
      await expect(field).toHaveAttribute("aria-expanded", "false");
      await field.click();
      await page.getByRole("option", { name: "Amber Dust" }).click();
      await expect(field).toContainText("Amber Dust");
      await expect(field).toBeFocused();
    });

    test("the profile preview fits a short stage and resizes while open", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 752, height: 580 });
      await page.goto("/preview/social-hover-card");
      await page.locator('[aria-haspopup="dialog"]').focus();
      const card = page.getByRole("dialog");
      await expect(card).toBeVisible();
      for (const height of [580, 440]) {
        await page.setViewportSize({ width: 752, height });
        // Layout position, so the entrance scale cannot hide an overflow.
        await expect
          .poll(() =>
            card.evaluate((el: HTMLElement) => {
              const anchor = el.offsetParent?.getBoundingClientRect().top ?? 0;
              return anchor + el.offsetTop + el.offsetHeight;
            }),
          )
          .toBeLessThanOrEqual(height - 8);
      }
      await page.keyboard.press("Escape");
      await expect(card).toBeHidden();
    });

    test("wheel items above the midpoint accept taps and keyboard activation", async ({
      page,
    }) => {
      await page.goto("/preview/orbital-image-wheel");
      await expect(page.locator("html")).toHaveClass(new RegExp(theme));
      // Enter the wheel first so its auto-rotation pauses before targeting an item.
      await page
        .getByRole("application", { name: "Orbital image wheel" })
        .hover();
      const forest = page.getByRole("button", { name: "forest" });
      await forest.click();
      await expect(forest).toHaveAttribute("aria-current", "true");
      const alpine = page.getByRole("button", { name: "alpine" });
      await alpine.press("Enter");
      await expect(alpine).toHaveAttribute("aria-current", "true");
    });

    test("the stepper disables decrement at the lower limit and re-enables it after a step", async ({
      page,
    }) => {
      await page.goto("/preview/stretch-stepper");
      const minus = page.getByRole("button", { name: "Decrease" });
      await expect(minus).toBeDisabled();
      await page.getByRole("button", { name: "Increase" }).click();
      await expect(minus).toBeEnabled();
      await minus.click();
      await expect(minus).toBeDisabled();
      await expect(
        page.getByRole("button", { name: "Current value: 0" }),
      ).toBeVisible();
    });

    test("video only restores focus after the dialog closes", async ({
      page,
    }) => {
      await page.goto("/preview/video-modal");
      const play = page.getByRole("button", { name: /Play SmoothUI/ });
      await expect(play).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(play).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(play).toBeFocused();
    });

    test("a message reveals its actions on keyboard focus as well as hover", async ({
      browserName,
      page,
    }) => {
      await page.goto("/preview/ai-message");
      const copy = page.getByRole("button", { name: "Copy", exact: true });
      await expect(copy).toHaveCSS("opacity", "0");
      // On macOS, WebKit uses Option-Tab to include native buttons.
      const allControls =
        browserName === "webkit" && process.platform === "darwin";
      await page.keyboard.press(allControls ? "Alt+Tab" : "Tab");
      await expect(copy).toBeFocused();
      await expect(copy).toHaveCSS("opacity", "1");
      await copy.blur();
      await expect(copy).toHaveCSS("opacity", "0");
      await copy.hover();
      await expect(copy).toHaveCSS("opacity", "1");
      await page.mouse.move(0, 0);
      await expect(copy).toHaveCSS("opacity", "0");
    });

    test("Escape cancels resize and arrow keys still resize the field", async ({
      page,
    }) => {
      await page.goto("/preview/liquid-grip");
      const field = page.getByRole("textbox", { name: "Message" });
      const grip = page.getByRole("button", { name: "Resize Message" });
      const height = () => field.evaluate((el) => el.clientHeight);
      const initial = await height();
      await grip.hover();
      const bounds = await grip.boundingBox();
      if (!bounds) {
        throw new Error("Missing resize grip");
      }
      await page.mouse.down();
      try {
        await page.mouse.move(
          bounds.x + bounds.width / 2,
          bounds.y + bounds.height / 2 + 40,
          { steps: 4 },
        );
        await expect.poll(height).toBeGreaterThan(initial);
        await page.keyboard.press("Escape");
        await expect.poll(height).toBe(initial);
      } finally {
        await page.mouse.up();
      }
      await grip.press("ArrowDown");
      await expect.poll(height).toBe(initial + 16);
    });
  });
}
