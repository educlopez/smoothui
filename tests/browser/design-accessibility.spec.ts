import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  test.describe(`design system accessibility in ${theme}`, () => {
    test.use({
      colorScheme: theme,
      contextOptions: { reducedMotion: "reduce" },
    });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "system"));
    });

    test("the shortcut has a spoken equivalent without duplicate key caps", async ({
      page,
    }) => {
      await page.goto("/preview/kbd");
      const demo = page.getByRole("main");
      await expect(demo).toMatchAriaSnapshot(`
        - main "kbd preview": Open command palette with Command + K
      `);
    });

    test("the options panel exposes the current unit and returns focus", async ({
      page,
    }) => {
      await page.goto("/preview/window-light");
      const options = page.getByRole("button", { name: "Options" });
      await options.click();
      const opening = page.getByRole("slider", { name: "Opening" });
      await expect(opening).toHaveAttribute("aria-valuetext", "74%");
      await opening.press("ArrowRight");
      await expect(opening).toHaveAttribute("aria-valuetext", "75%");
      await page.keyboard.press("Escape");
      await expect(options).toBeFocused();
      await expect(opening).toHaveCount(0);
    });

    test("fractional ranges keep the precision of the visible value", async ({
      page,
    }) => {
      await page.goto("/preview/aurora-curtain");
      await page.getByRole("button", { name: "Options" }).click();
      const grain = page.getByRole("slider", { name: "Grain" });
      await expect(grain).toHaveAttribute("aria-valuetext", "0.22");
      await grain.press("ArrowRight");
      await expect(grain).toHaveAttribute("aria-valuetext", "0.24");
    });

    test("visual previews expose a description or state", async ({ page }) => {
      for (const [slug, name] of [
        ["orb", "Orb, bloom preset"],
        ["squircle", "Square tile with continuously curved corners"],
      ]) {
        await page.goto(`/preview/${slug}`);
        await expect(page.getByRole("img", { name })).toHaveCount(1);
      }
      for (const [slug, message] of [
        ["skeleton", "Loading profile"],
        ["siri-orb", "Assistant: idle"],
      ]) {
        await page.goto(`/preview/${slug}`);
        await expect(page.getByRole("main").getByRole("status")).toHaveText(
          message,
        );
      }
    });

    test("heading names exclude the independently focusable copy action", async ({
      page,
    }) => {
      for (const path of [
        "/docs/guides/ai-approval-flow",
        "/blog/introducing-ui-craft",
      ]) {
        await page.goto(path);
        const heading = page.locator("h2:has(> a[data-card] + button)").first();
        const link = heading.locator("a[data-card]");
        await expect(heading).toHaveAccessibleName(
          (await link.innerText()).trim(),
        );
        const copy = heading.getByRole("button", { name: "Copy Anchor Link" });
        await link.press("Tab");
        await expect(copy).toBeFocused();
        await expect(copy).toHaveCSS("opacity", "1");
      }
    });

    test("blog theme switch hydrates and shows one icon before and after toggling", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/blog/introducing-ui-craft");
      const toggle = page.getByRole("button", { name: "Theme Switcher" });
      const icon = toggle.locator("svg:visible");
      await expect(page.locator("html")).toContainClass(theme);
      await expect(icon).toHaveCount(1);
      await toggle.click();
      await expect(page.locator("html")).toContainClass(
        theme === "dark" ? "light" : "dark",
      );
      await expect(icon).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test("theme demo starts in the page theme and switches locally", async ({
      page,
    }) => {
      await page.goto("/preview/theme-toggle");
      const current = theme === "dark" ? "Dark" : "Light";
      const next = theme === "dark" ? "Light" : "Dark";
      const toggle = page
        .locator("[data-live-demo-preview] button[aria-pressed]")
        .first();
      await expect(toggle).toHaveAccessibleName(
        `${current} theme. Activate to switch to ${next}.`,
      );
      await toggle.click();
      await expect(toggle).toHaveAccessibleName(
        `${next} theme. Activate to switch to ${current}.`,
      );
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`\\b${theme}\\b`),
      );
    });

    test("copy feedback keeps the filename on the focused action", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: () => Promise.reject(new Error("Clipboard unavailable")),
          },
        });
      });
      await page.goto("/preview/code-block");
      const copy = page.getByRole("button", {
        name: "Copy code from counter.tsx",
        exact: true,
      });
      await copy.focus();
      await page.keyboard.press("Enter");
      await expect(copy).toBeFocused();
      await expect(
        page.getByRole("status").filter({ hasText: "Could not copy" }),
      ).toBeAttached();
    });

    test("compact previews fit the available inline space", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 212 });
      for (const slug of [
        "navigation-menu",
        "otp-field",
        "pagination",
        "tabs",
        "toolbar",
      ]) {
        await page.goto(`/preview/${slug}`);
        const preview = page.locator("[data-live-demo-preview]");
        await expect(preview).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          slug,
        ).toBe(320);
        const outside = await preview.evaluate((root) =>
          Array.from(root.querySelectorAll("button, a[href], input")).some(
            (field) => {
              const rect = field.getBoundingClientRect();
              return (
                rect.width > 1 &&
                (rect.left < -1 || rect.right > window.innerWidth + 1)
              );
            },
          ),
        );
        expect(outside, slug).toBe(false);
      }
    });

    test("a short viewport keeps Options clear of the scrollable chart", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 212 });
      await page.goto("/preview/area-chart");
      const options = page.getByRole("button", { name: "Options" });
      const preview = page.locator("[data-live-demo-preview]");
      await expect(options).toBeVisible();
      await expect
        .poll(() =>
          preview.evaluate((frame) => {
            const button = frame.querySelector("[data-demo-options]");
            return (
              button &&
              frame.scrollWidth === frame.clientWidth &&
              frame.getBoundingClientRect().bottom <=
                button.getBoundingClientRect().top
            );
          }),
        )
        .toBe(true);
      await options.click();
      await expect(options).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(options).toBeFocused();
    });

    test("reduced motion exposes each logo destination only once", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 212 });
      await page.goto("/blocks/preview/logo-cloud-2");
      const links = page.getByRole("link", { name: /^Visit / });
      await expect(links).toHaveCount(8);
      await links.last().focus();
      await expect(links.last()).toBeInViewport({ ratio: 1 });
    });

    test("chat leaves room for both the transcript and the composer", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 212 });
      await page.goto("/preview/chat-template");
      const suggestion = page.getByRole("button", {
        name: "Show the margin per scoop",
      });
      await expect(suggestion).toBeInViewport();
      const composer = page.getByRole("textbox", {
        name: "Ask about the shop",
      });
      await composer.focus();
      await expect(composer).toBeInViewport({ ratio: 1 });
    });

    test("gooey actions are reachable only while open and Escape restores focus", async ({
      page,
    }) => {
      await page.goto("/preview/gooey-filter");
      const trigger = page.getByRole("button", { name: "Open actions" });
      const firstAction = page.getByRole("button", { name: "Add image" });
      await expect(trigger).toBeVisible();
      await expect(firstAction).toHaveCount(0);
      await trigger.press("Enter");
      await page.keyboard.press("Tab");
      await expect(firstAction).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await expect(firstAction).toHaveCount(0);
    });

    test("a collapsed picker leaves no options in the tab order", async ({
      page,
    }) => {
      await page.goto("/preview/pixel-cascade");
      const picker = page.getByRole("combobox");
      await expect(picker).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByRole("option")).toHaveCount(0);
      await page.keyboard.press("Tab");
      await expect(picker).toBeFocused();
      await picker.press("ArrowDown");
      const next = page.getByRole("option", { name: "Cobalt Haze" });
      await expect(next).toBeVisible();
      await expect(picker).toHaveAttribute(
        "aria-activedescendant",
        await next.evaluate((node) => node.id),
      );
      await picker.press("Escape");
      await expect(picker).toBeFocused();
      await expect(picker).toContainText("Obsidian Glow");
      await expect(page.getByRole("listbox")).toHaveCount(0);
      await picker.press("ArrowDown");
      await picker.press("Enter");
      await expect(picker).toContainText("Cobalt Haze");
      await expect(picker).toHaveAttribute("aria-expanded", "false");
    });

    test("chart handles announce the selected dates and stay ordered", async ({
      page,
    }) => {
      await page.goto("/preview/chart");
      const start = page.locator('[data-slot="chart-brush-handle-start"]');
      const end = page.locator('[data-slot="chart-brush-handle-end"]');
      await expect(start).toHaveRole("slider");
      await expect(end).toHaveRole("slider");
      await start.press("Home");
      await expect(start).toHaveAttribute("aria-valuenow", "0");
      const firstDate = await start.getAttribute("aria-valuetext");
      expect(firstDate).toBeTruthy();
      await start.press("ArrowRight");
      await expect(start).toHaveAttribute("aria-valuenow", "1");
      expect(await start.getAttribute("aria-valuetext")).not.toBe(firstDate);
      await end.press("Home");
      await expect(end).toHaveAttribute("aria-valuenow", "2");
      await start.press("End");
      await expect(start).toHaveAttribute("aria-valuenow", "1");
    });

    test("prompt reports the character limit and recovers after editing", async ({
      page,
    }) => {
      await page.goto("/preview/ai-prompt-input");
      const field = page.getByRole("textbox");
      await field.fill("a".repeat(281));
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(field).toHaveAccessibleDescription(
        "281 of 280 characters, over limit",
      );
      await field.fill("A short question");
      await expect(field).not.toHaveAttribute("aria-invalid", "true");
      await expect(field).toHaveAccessibleDescription("");
    });

    test("reduced motion leaves hero content sharp after hydration", async ({
      page,
    }) => {
      await page.goto("/blocks/preview/header-3");
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
      await expect
        .poll(() =>
          heading.evaluate((node) => {
            for (
              let element: Element | null = node;
              element;
              element = element.parentElement
            ) {
              const style = getComputedStyle(element);
              if (
                style.opacity !== "1" ||
                !["none", "blur(0px)"].includes(style.filter)
              ) {
                return false;
              }
            }
            return true;
          }),
        )
        .toBe(true);
    });

    test("rail sections are reachable before the last trigger", async ({
      page,
    }) => {
      await page.goto("/preview/rail-drawer");
      const overview = page.getByRole("button", { name: "Overview" });
      await overview.press("Enter");
      await expect(
        page.getByRole("button", { name: "Workspace" }),
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(overview).toBeFocused();
      await expect(overview).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Tab");
      await page.keyboard.press("ArrowRight");
      await expect(
        page.getByRole("button", { name: "All projects" }),
      ).toBeFocused();
    });

    test("moving between citations releases the previous preview", async ({
      page,
    }) => {
      await page.goto("/preview/ai-citation");
      const first = page.getByRole("link", { name: /^1: Duolingo/ });
      const second = page.getByRole("link", {
        name: /^2: Rebuilding the Strava/,
      });
      await first.focus();
      await expect(first).toHaveAccessibleDescription(/blog\.duolingo\.com/);
      await page.keyboard.press("Tab");
      await expect(second).toBeFocused();
      await expect(second).toHaveAccessibleDescription(/strava\.com/);
      await expect(first).not.toHaveAttribute("aria-describedby");
      await expect(
        page.getByText("Duolingo on animation performance"),
      ).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(second).toBeFocused();
      await expect(second).not.toHaveAttribute("aria-describedby");
    });

    test("Theme Studio reports clipboard denial, not a false confirmation", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: () =>
              Promise.reject(new DOMException("Denied", "NotAllowedError")),
          },
        });
      });
      await page.goto("/playground");
      const settings = page.getByRole("complementary", {
        name: "Theme settings",
      });
      const search = settings.getByRole("searchbox");
      await search.focus();
      await page.keyboard.press("Tab");
      await expect(
        settings.getByRole("button", { name: "Select Candy theme" }),
      ).toBeFocused();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(
        settings.getByRole("button", { name: "Select Indigo theme" }),
      ).toHaveAttribute("aria-pressed", "true");
      await settings
        .getByRole("button", { name: "Copy preset link" })
        .press("Enter");
      await expect(settings.getByRole("status")).toHaveText(/Could not copy/);
    });

    test("keyboard focus reaches visible breadcrumb links without animation", async ({
      page,
    }) => {
      await page.goto("/preview/breadcrumb");
      const home = page
        .getByRole("navigation", { name: "Documentation" })
        .getByRole("link", { name: "Home" });
      await page.keyboard.press("Tab");
      await expect(home).toBeFocused();
      await expect(home).not.toHaveCSS("box-shadow", "none");
      expect(
        await home.evaluate((node) =>
          node.checkVisibility({ opacityProperty: true }),
        ),
      ).toBe(true);
    });
  });
}
