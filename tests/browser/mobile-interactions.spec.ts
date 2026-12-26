import { expect, test } from "@playwright/test";

const tabletViewports = [
  { height: 1194, width: 834 },
  { height: 834, width: 1194 },
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`touch interactions in ${theme}`, () => {
    test.use({
      colorScheme: theme,
      hasTouch: true,
      isMobile: true,
      contextOptions: { reducedMotion: "reduce" },
      viewport: { height: 812, width: 375 },
    });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "system"));
    });

    test("a sparkline keeps the tapped point until focus moves", async ({
      page,
    }) => {
      await page.goto("/preview/sparkline");
      const visitors = page.getByRole("group", { name: /Daily visitors/ });
      const signups = page.getByRole("group", { name: /Daily sign-ups/ });
      await visitors.tap();
      await expect(visitors).toHaveAttribute("data-hovered-index", /\d+/);
      await signups.tap();
      await expect(visitors).not.toHaveAttribute("data-hovered-index", /\d+/);
      await expect(signups).toHaveAttribute("data-hovered-index", /\d+/);
      await page.touchscreen.tap(12, 24);
      await expect(signups).not.toHaveAttribute("data-hovered-index", /\d+/);
    });

    test("flipping a fixed pair reverses its displayed rate", async ({
      page,
    }) => {
      await page.goto("/preview/swap-panel");
      const flip = page.getByRole("button", {
        name: "Flip pay and receive tokens",
      });
      await expect(
        page.getByRole("button", { name: /Change .* token/ }),
      ).toHaveCount(0);
      await flip.tap();
      await expect(page.getByText(/^1 LUMEN = 2\.427.* NEBU$/)).toBeVisible();
      await flip.tap();
      await expect(page.getByText("1 NEBU = 0.412 LUMEN")).toBeVisible();
    });

    test("taps toggle comparison series without requiring a drag", async ({
      page,
    }) => {
      await page.goto("/preview/ticker-drop");
      const company = page.getByRole("button", { name: "Compare NVIDIA" });
      await company.tap();
      await expect(company).toHaveAttribute("aria-pressed", "true");
      const remove = page.getByRole("button", {
        name: "Remove NVIDIA from comparison",
      });
      await remove.tap();
      await expect(company).toHaveAttribute("aria-pressed", "false");
      await expect(remove).toHaveCount(0);
      await company.press("Enter");
      await expect(remove).toBeVisible();
      await company.tap();
      await expect(remove).toHaveCount(0);
    });

    test("the folded fan offers the reverse action", async ({ page }) => {
      await page.goto("/preview/paper-fan");
      const fold = page.getByRole("button", {
        name: "Fold prints",
        exact: true,
      });
      await fold.tap();
      await page.getByRole("button", { name: "Unfold prints" }).tap();
      await expect(fold).toBeVisible();
    });

    test("tapping another mark replaces the pinned preview", async ({
      page,
    }) => {
      await page.goto("/preview/marker-swipe");
      const sand = page.getByRole("button", { name: "black sand" });
      const lagoon = page.getByRole("button", { name: "lagoon" });
      await sand.tap();
      await expect(sand).toHaveAttribute("aria-expanded", "true");
      await lagoon.tap();
      await expect(sand).toHaveAttribute("aria-expanded", "false");
      await expect(lagoon).toHaveAttribute("aria-expanded", "true");
      await page.touchscreen.tap(16, 24);
      await expect(lagoon).toHaveAttribute("aria-expanded", "false");
    });

    test("each card can be lifted by its exposed edge without hover", async ({
      page,
    }) => {
      await page.goto("/preview/pocket-cards");
      for (const viewport of tabletViewports) {
        await page.setViewportSize(viewport);
        for (const id of ["reserve", "everyday", "studio"]) {
          const card = page.locator(`[data-pocket-card="${id}"]`);
          await expect
            .poll(() =>
              card.evaluate((element) => {
                const { left, top, width } = element.getBoundingClientRect();
                for (let row = 0; row < 40; row++) {
                  const hit = document.elementFromPoint(
                    left + width / 2,
                    top + row + 0.1,
                  );
                  if (!element.contains(hit)) {
                    return row;
                  }
                }
                return 40;
              }),
            )
            .toBe(40);
          await card.tap({ position: { x: 52, y: 20 } });
          await expect(card).toHaveAttribute("aria-expanded", "true");
          await page.touchscreen.tap(16, 24);
          await expect(card).toHaveAttribute("aria-expanded", "false");
        }
      }
    });

    test("the record seeks clockwise without toggling playback", async ({
      page,
    }) => {
      await page.goto("/preview/music-toggle");
      const ring = page.getByRole("slider", { name: /^Seek/ });
      const play = page.getByRole("button", { name: /^Play/ });
      const width = await ring.evaluate(
        (el) => el.getBoundingClientRect().width,
      );
      await ring.tap({ position: { x: width - 4, y: width / 2 } });
      await expect(ring).toHaveAttribute("aria-valuenow", "25");
      await ring.tap({ position: { x: width / 2, y: width - 4 } });
      await expect(ring).toHaveAttribute("aria-valuenow", "50");
      await play.tap();
      await expect(page.getByRole("button", { name: /^Pause/ })).toBeVisible();
      await expect(ring).toHaveAttribute("aria-valuenow", "50");
    });

    test("a new stroke uses the selected ink and keeps it through redo", async ({
      page,
    }) => {
      await page.goto("/preview/ink-studio");
      const drawing = page.getByRole("img", { name: "Drawing area" });
      const pen = page.getByRole("button", { name: "Ink brand" });
      await pen.tap();
      await expect(pen).toHaveAttribute("aria-pressed", "true");
      const color = await pen
        .locator(":scope > span")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      await drawing.tap();
      const line = drawing.locator("path[data-id]");
      await expect(line).toHaveAttribute("stroke", color);
      await page.getByRole("button", { name: "Undo stroke" }).tap();
      await expect(line).toHaveCount(0);
      await page.getByRole("button", { name: "Redo stroke" }).tap();
      await expect(line).toHaveAttribute("stroke", color);
      await page.getByRole("button", { name: "Erase stroke" }).tap();
      const { x, y } = await line.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        return { x: bounds.x, y: bounds.y + 5 };
      });
      await page.touchscreen.tap(x, y);
      await expect(line).toHaveCount(0);
    });

    test("rear wallet cards stay selectable with reduced motion", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 568, width: 320 });
      await page.goto("/preview/wallet-card");
      for (const name of [/Savings/, /Travel/, /Reserve/, /Everyday/]) {
        const card = page.getByRole("option", { name });
        await expect(card).toBeVisible();
        const position = await card.evaluate((node) => ({
          x: node.clientWidth / 2,
          y: node.clientHeight - 20,
        }));
        await card.tap({ position });
        await expect(card).toHaveAttribute("aria-selected", "true");
      }
    });

    test("touch opens the time zone trigger and commits the tapped option", async ({
      page,
    }) => {
      for (const viewport of tabletViewports) {
        await page.setViewportSize(viewport);
        await page.goto("/preview/responsive-combobox");
        const input = page.getByRole("combobox");
        await page.getByRole("button", { name: /Show options/ }).tap();
        await expect(input).toHaveAttribute("aria-expanded", "true");
        await page.getByRole("option", { name: "Lisbon" }).tap();
        await expect(input).toHaveValue("Lisbon");
        await expect(input).toHaveAttribute("aria-expanded", "false");
      }
    });

    test("a tap outside dismisses the context breakdown without requiring focus", async ({
      page,
    }) => {
      await page.goto("/preview/ai-context-meter");
      const meter = page.getByRole("button", { name: /Context window/ });
      for (const viewport of tabletViewports) {
        await page.setViewportSize(viewport);
        await meter.tap();
        await expect(meter).toHaveAttribute("aria-expanded", "true");
        await page.touchscreen.tap(16, 24);
        await expect(meter).toHaveAttribute("aria-expanded", "false");
      }
    });

    test("a testimonial can be dismissed before opening the next one", async ({
      page,
    }) => {
      await page.goto("/preview/inline-testimonials");
      const quotes = page.locator(
        "button[aria-controls^='inline-testimonial-']",
      );
      for (const viewport of tabletViewports) {
        await page.setViewportSize(viewport);
        for (const quote of [quotes.nth(1), quotes.last()]) {
          await quote.tap();
          await expect(quote).toHaveAttribute("aria-expanded", "true");
          await page.touchscreen.tap(16, 24);
          await expect(quote).toHaveAttribute("aria-expanded", "false");
          await expect(page.locator("[data-inline-quote]")).toHaveCount(0);
        }
      }
    });

    test("the gel canvas fills the tablet without an extra scroll area", async ({
      page,
    }) => {
      await page.goto("/preview/gel-type");
      const stage = page.locator("[data-experiment-canvas]");
      for (const width of [834, 1194]) {
        const height = width === 834 ? 1194 : 834;
        await page.setViewportSize({ height, width });
        await expect(stage).toHaveCSS("width", `${width}px`);
        await expect(stage).toHaveCSS("height", `${height}px`);
        await expect
          .poll(() =>
            page.evaluate(() => document.documentElement.scrollHeight),
          )
          .toBe(height);
      }
    });

    test("pin photographs are only visible on the reverse face", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 1194, width: 834 });
      for (const reducedMotion of ["reduce", "no-preference"] as const) {
        await page.emulateMedia({ reducedMotion });
        await page.goto("/preview/pin-gallery");
        const pins = page.locator("[data-pin]");
        const first = pins.first();
        const photo = first.locator("img");
        await expect(photo).toHaveCSS("visibility", "hidden");
        await first.tap();
        await expect(photo).toHaveCSS("visibility", "visible");
        await pins.nth(1).tap();
        await expect(photo).toHaveCSS("visibility", "hidden");
        await expect(pins.nth(1).locator("img")).toHaveCSS(
          "visibility",
          "visible",
        );
      }
    });

    test("the essay has scroll travel even on a tall tablet", async ({
      page,
    }) => {
      await page.goto("/preview/scroll-progress");
      const essay = page.getByRole("region", { name: "Essay" });
      const progress = page.getByRole("progressbar", {
        name: "Reading progress",
      });
      for (const viewport of [
        { height: 1194, width: 834 },
        { height: 1366, width: 1024 },
        { height: 834, width: 1194 },
      ]) {
        await page.setViewportSize(viewport);
        await essay.evaluate((element) => {
          element.scrollTop = 0;
        });
        await expect(progress).toHaveAttribute("aria-valuenow", "0");
        await essay.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
        await expect(progress).toHaveAttribute("aria-valuenow", "100");
      }
    });

    test("kinetic type remains in the panel at the end of a swipe", async ({
      page,
    }) => {
      await page.goto("/preview/kinetic-type-scroll");
      const panel = page.locator(".overflow-y-auto.overscroll-contain").first();
      for (const width of [834, 1194]) {
        await page.setViewportSize({
          height: width === 834 ? 1194 : 834,
          width,
        });
        await panel.evaluate((node) => {
          node.scrollTop = node.scrollHeight;
        });
        await expect
          .poll(() =>
            panel.evaluate((node) => {
              const bounds = node.getBoundingClientRect();
              const words = node.querySelectorAll("span[aria-hidden]");
              return (
                node.scrollTop > 0 &&
                words.length > 0 &&
                Array.from(words).every((word) => {
                  const rect = word.getBoundingClientRect();
                  return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
                })
              );
            }),
          )
          .toBe(true);
      }
    });

    test("tablet fields keep touch sizing across rotation", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 1194, width: 834 });
      await page.goto("/preview/country-picker");
      await page.getByRole("button", { name: /France/ }).tap();
      const search = page.getByLabel("Search countries");
      await expect(search).toHaveCSS("font-size", "16px");
      await search.fill("Spain");
      await page.setViewportSize({ height: 834, width: 1194 });
      await expect(search).toHaveValue("Spain");
      await expect(search).toHaveCSS("font-size", "16px");
      await expect(search).toBeInViewport({ ratio: 1 });

      await page.goto("/preview/ratio-frame");
      await expect(page.getByLabel("Width", { exact: true })).toHaveCSS(
        "font-size",
        "16px",
      );
      await expect(page.getByRole("button", { name: "Scrub width" })).toHaveCSS(
        "width",
        "40px",
      );
      await page.goto("/preview/helpful-pulse");
      await page.getByRole("button", { exact: true, name: "Helpful" }).tap();
      const comment = page.getByRole("textbox", { name: "Comment" });
      await expect(comment).toHaveCSS("font-size", "16px");
      await expect(comment).toHaveCSS("height", "40px");
    });

    test("the tablet composer reveals one full touch row", async ({ page }) => {
      await page.setViewportSize({ height: 1194, width: 834 });
      await page.goto("/preview/backplate-composer");
      const apps = page.getByRole("button", { name: "Connect apps" });
      const body = page.locator("[data-composer-body]");
      await expect(apps).toHaveCSS("height", "40px");
      const offset = () =>
        body.evaluate(
          (node) =>
            node.getBoundingClientRect().top -
            (node.parentElement?.getBoundingClientRect().top ?? 0),
        );
      await expect.poll(offset).toBe(0);
      await apps.tap();
      await expect.poll(offset).toBe(40);
      await page.setViewportSize({ height: 834, width: 1194 });
      await expect.poll(offset).toBe(40);
    });

    test("the full seek row works above and below the visible line", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 1194, width: 834 });
      await page.goto("/preview/video-modal");
      await page.getByRole("button", { name: /Play SmoothUI/ }).tap();
      const seek = page.getByRole("slider", { name: "Seek" });
      await expect(seek).toHaveCSS("height", "40px");
      await expect(seek).toHaveAttribute("aria-valuemax", "8");
      const width = await seek.evaluate((node) => node.clientWidth);
      await seek.tap({ position: { x: width / 4, y: 4 } });
      await expect(seek).toHaveAttribute("aria-valuenow", "2");
      await seek.tap({ position: { x: width * 0.75, y: 36 } });
      await expect(seek).toHaveAttribute("aria-valuenow", "6");
    });

    test("the feedback form opens at 320px with reduced motion", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 568, width: 320 });
      await page.goto("/preview/morph-surface");
      await page.getByRole("button", { name: "Ask AI" }).tap();
      const field = page.getByRole("textbox");
      await expect(field).toBeInViewport({ ratio: 1 });
      await expect(field).toBeEditable();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(320);
    });

    test("localized chart details fit a narrow screen on the first tap", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 568, width: 320 });
      await page.goto("/preview/line-chart");
      const plot = page.locator('[data-slot="chart-hit-area"]').first();
      await expect(plot).toBeInViewport({ ratio: 1 });
      const { width, height } = await plot.evaluate((node) => ({
        width: node.getBoundingClientRect().width,
        height: node.getBoundingClientRect().height,
      }));
      await plot.tap({ position: { x: width * 0.72, y: height / 2 } });
      const panel = page.locator('[data-slot="chart-tooltip-panel"]');
      await expect(panel).toBeInViewport({ ratio: 1 });
      await expect
        .poll(() =>
          panel.evaluate((node) => node.scrollWidth - node.clientWidth),
        )
        .toBeLessThanOrEqual(1);

      await page.goto("/preview/sankey-chart");
      await page.locator('[data-mark="node"][data-index="4"]').tap();
      await expect(page.locator('[data-slot="sankey-tooltip"]')).toBeInViewport(
        {
          ratio: 1,
        },
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(320);
    });

    test("dismissed cards do not widen the page", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      for (const [slug, width, name] of [
        ["reviews-carousel", 430, "Go to review 5"],
        ["scrollable-card-stack", 320, "Go to card 3 of 4"],
      ] as const) {
        await page.setViewportSize({ height: 844, width });
        await page.goto(`/preview/${slug}`);
        const step = page.getByLabel(name, { exact: true });
        await step.tap();
        await expect(step).toHaveAttribute(
          slug === "reviews-carousel" ? "aria-current" : "aria-selected",
          "true",
        );
        const widest = await page.evaluate(async () => {
          let max = 0;
          for (let frame = 0; frame < 36; frame++) {
            // Sample consecutive paints during the exit.
            await new Promise(requestAnimationFrame);
            max = Math.max(max, document.documentElement.scrollWidth);
          }
          return max;
        });
        expect(widest).toBe(width);
      }
    });

    test("inline previews stay inside both edges after text reflows", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 568, width: 320 });
      await page.goto("/preview/ai-citation");
      for (const label of [
        "1: Duolingo on animation performance",
        "2: Rebuilding the Strava design language",
      ]) {
        const marker = page.getByRole("link", { exact: true, name: label });
        await marker.focus();
        const card = page.locator('[id$="-card"].overlay-surface');
        for (const viewport of [
          { height: 568, width: 320 },
          { height: 844, width: 390 },
          { height: 932, width: 430 },
        ]) {
          await page.setViewportSize(viewport);
          await expect(card).toBeInViewport({ ratio: 1 });
          await expect
            .poll(() =>
              page.evaluate(() => document.documentElement.scrollWidth),
            )
            .toBe(viewport.width);
        }
        await page.keyboard.press("Escape");
        await expect(card).toHaveCount(0);
        await page.setViewportSize({ height: 568, width: 320 });
      }
    });

    test("leaving a link after a tap does not start a hover trail", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/preview/preview-trail");
      const link = page.getByRole("link", { name: /Atmosphere/ });
      await link.evaluate((node) => {
        node.addEventListener("click", (event) => event.preventDefault(), {
          once: true,
        });
      });
      await link.tap();
      const stage = link.locator("span[aria-hidden=true]").first();
      expect(await stage.evaluate((node) => node.style.opacity)).not.toBe("1");
    });

    test("a profile stays open on first tap and closes on the next", async ({
      page,
    }) => {
      await page.goto("/preview/social-hover-card");
      const trigger = page.getByRole("button", { name: /^@/ });
      await trigger.tap();
      await expect(page.getByRole("dialog")).toBeVisible();
      await trigger.tap();
      await expect(page.getByRole("dialog")).toBeHidden();
    });

    test("a follow action stays selected after dismissing the profile", async ({
      page,
    }) => {
      for (const viewport of tabletViewports) {
        await page.setViewportSize(viewport);
        await page.goto("/preview/social-hover-card");
        const trigger = page.getByRole("button", { name: /^@/ });
        const dialog = page.getByRole("dialog");
        await trigger.tap();
        await dialog.getByRole("button", { name: "Follow", exact: true }).tap();
        await expect(dialog).toBeVisible();
        await page.touchscreen.tap(16, 24);
        await expect(dialog).toBeHidden();
        await trigger.tap();
        await expect(
          dialog.getByRole("button", { pressed: true }),
        ).toBeVisible();
      }
    });

    test("the comment expands inside the viewport", async ({ page }) => {
      await page.goto("/preview/figma-comment");
      const trigger = page.getByRole("button", { name: /Comment by/ });
      await trigger.tap();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      const card = trigger.locator("..");
      await expect
        .poll(() =>
          card.evaluate((element) => {
            const { left, right, width } = element.getBoundingClientRect();
            return width > 150 && left >= 0 && right <= window.innerWidth;
          }),
        )
        .toBe(true);
    });

    test("expanded details fit the card, including a second selection", async ({
      page,
    }) => {
      await page.goto("/preview/expandable-cards");
      for (const name of ["Sunrise Yoga", "Supper Club"]) {
        const title = page.getByRole("button", { exact: true, name });
        await title.tap();
        await expect(title).toHaveAttribute("aria-expanded", "true");
        const card = page.locator("[data-card-id]").filter({ has: title });
        await expect
          .poll(() =>
            card.evaluate((element) => {
              const bounds = element.getBoundingClientRect();
              const viewport = element.parentElement?.getBoundingClientRect();
              const details = element
                .querySelector("p")
                ?.getBoundingClientRect();
              return Boolean(
                viewport &&
                details &&
                bounds.left >= viewport.left - 1 &&
                bounds.right <= viewport.right + 1 &&
                details.right <= bounds.right &&
                details.left >= bounds.left &&
                details.bottom <= bounds.bottom,
              );
            }),
          )
          .toBe(true);
      }
    });

    test("stepper taps flank the quantity and dragging commits only on release", async ({
      page,
      browserName,
    }) => {
      await page.goto("/preview/digit-roll");
      const quantity = page.getByRole("spinbutton", { name: "Quantity" });
      const minus = page.getByRole("button", { name: "Decrease value" });
      const plus = page.getByRole("button", { name: "Increase value" });
      await expect(quantity).toHaveValue("3");
      const center = await quantity.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });
      expect((await minus.boundingBox())?.x).toBeLessThan(center.x);
      expect((await plus.boundingBox())?.x).toBeGreaterThan(center.x);
      await plus.tap();
      await expect(quantity).toHaveValue("4");
      await minus.tap();
      await expect(quantity).toHaveValue("3");
      if (browserName !== "chromium") {
        return;
      }
      const session = await page.context().newCDPSession(page);
      const drag = async (end: "touchCancel" | "touchEnd") => {
        await session.send("Input.dispatchTouchEvent", {
          touchPoints: [center],
          type: "touchStart",
        });
        for (const offset of [16, 32, 48, 64]) {
          await session.send("Input.dispatchTouchEvent", {
            touchPoints: [{ x: center.x + offset, y: center.y }],
            type: "touchMove",
          });
        }
        await expect(quantity).not.toHaveValue("3");
        await session.send("Input.dispatchTouchEvent", {
          touchPoints: [],
          type: end,
        });
      };
      await drag("touchCancel");
      await expect(quantity).toHaveValue("3");
      await drag("touchEnd");
      await expect(quantity).toHaveValue("11");
      await session.detach();
    });
  });
}
