import { expect, test } from "@playwright/test";

const BUNDLE_BUTTON = /Open install bundle/;
const CIRCLE_CLIP = /^circle\(/;
const OVERLAY_CLASS = /overlay-surface/;
const PORTFOLIO_SURFACE = /portfolio-float-surface/;
const CLASS_NAME_PROP = /className/;

test("the floating bar keeps its width and fits each panel independently", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Floating Navigation" });
  const shell = nav.locator("[data-floating-island]");
  await expect(shell).toHaveClass(OVERLAY_CLASS);
  const compact = await shell.boundingBox();
  const bundle = nav.getByRole("button", { name: BUNDLE_BUTTON });
  await bundle.click();
  const panel = nav.getByRole("region", { name: "Install bundle" });
  await expect(panel).toBeFocused();
  if (!compact) {
    throw new Error("Floating island did not render");
  }
  expect(await shell.boundingBox()).toEqual(compact);
  const bundleBox = await panel.boundingBox();
  expect(bundleBox?.width).toBeGreaterThan(compact.width);
  expect(bundleBox && bundleBox.y + bundleBox.height).toBeLessThan(compact.y);
  await panel.press("Escape");
  await expect(bundle).toBeFocused();
  await expect(panel).toHaveCount(0);

  await nav.getByRole("button", { name: "Open theme settings" }).click();
  const theme = nav.getByRole("region", { name: "Theme settings" });
  await expect(theme).toBeVisible();
  expect(await shell.boundingBox()).toEqual(compact);
  const themeBox = await theme.boundingBox();
  expect(themeBox?.width).toBeLessThan(bundleBox?.width ?? 0);

  const pm = nav.getByRole("button", { name: "Package manager: pnpm" });
  await pm.focus();
  await pm.press("Enter");
  const menu = nav.getByRole("region", { name: "Package manager" });
  await expect(menu).toBeVisible();
  expect(await shell.boundingBox()).toEqual(compact);
  const menuBox = await menu.boundingBox();
  expect(menuBox?.width).toBeLessThan(compact.width);
  const current = menu.getByRole("button", { exact: true, name: "pnpm" });
  await expect(current).toHaveAttribute("aria-pressed", "true");
  await menu.getByRole("button", { exact: true, name: "npm" }).click();
  await expect(
    nav.getByRole("button", { name: "Package manager: npm" })
  ).toBeFocused();
});

test("the portfolio status island opens with Enter and closes with Escape without a shader in reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/dynamic-island");
  const status = page.getByRole("button", { name: "Whispering to agents" });
  await expect(status).toHaveAttribute("aria-expanded", "false");
  await status.focus();
  await status.press("Enter");
  await expect(status).toHaveAttribute("aria-expanded", "true");
  await expect(status).toBeFocused();
  await expect(page.locator("[data-island-glow]")).toHaveCount(0);
  await status.press("Escape");
  await expect(status).toHaveAttribute("aria-expanded", "false");
  await expect(status).toBeFocused();
});

test("Shader Tint has two canvas layers and supports arrow keys", async ({
  page,
}) => {
  await page.goto("/preview/shader-tint");
  const dock = page.getByRole("group", { name: "Shader tint" });
  await dock.getByRole("button", { name: "SmoothUI" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    dock.getByRole("button", { name: "Sparkbites" })
  ).toHaveAttribute("aria-pressed", "true");
  await expect(dock.locator("canvas")).toHaveCount(2);
});

test("Rich Popover reveals a supplied image from the keyboard", async ({
  page,
}) => {
  await page.goto("/preview/rich-popover");
  const link = page.getByRole("button", { name: "smoothui.dev" });
  await link.focus();
  await link.press("Enter");
  await expect(
    page.getByRole("img", { name: "SmoothUI homepage preview" })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(link).toBeFocused();
});

test("Siri Orb clips the animated mesh independently of the halo", async ({
  page,
}) => {
  await page.goto("/preview/siri-orb");
  const clip = page.locator("[data-siri-orb-clip]");
  await expect(clip).toHaveCSS("clip-path", CIRCLE_CLIP);
  const paint = await clip.evaluate((disc) => {
    const { x, y, width, height } = disc.getBoundingClientRect();
    const mesh = disc.querySelector(".siri-orb");
    return {
      backdrop: mesh ? getComputedStyle(mesh, "::after").backdropFilter : "",
      center: disc.contains(
        document.elementFromPoint(x + width / 2, y + height / 2)
      ),
      corner: disc.contains(document.elementFromPoint(x + 2, y + 2)),
      haloOutside: Boolean(disc.previousElementSibling),
    };
  });
  expect(paint).toEqual({
    backdrop: "none",
    center: true,
    corner: false,
    haloOutside: true,
  });
});

test("AI Orb Face renders eyes on the shared CSS material without WebGL", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/ai-orb-face");
  await expect(page.locator("[data-siri-orb-clip]").first()).toHaveCSS(
    "clip-path",
    CIRCLE_CLIP
  );
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator(".sui-agent-orb-face-eyes rect")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Options" })).toHaveCount(0);
});

test("the portfolio island exposes all eight scenes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/dynamic-island");
  const scene = page.getByRole("combobox", { name: "Island scene" });
  await expect(scene).toHaveCount(0);
  await page.getByRole("button", { name: "Options" }).click();
  await expect(scene).toBeEnabled();
  const menu = page.getByRole("listbox");
  const pickScene = async (label: string) => {
    await scene.click();
    await menu.getByRole("option", { exact: true, name: label }).click();
  };
  await scene.click();
  await expect(menu.getByRole("option")).toHaveCount(8);
  await scene.press("Escape");
  for (const [option, label] of [
    ["dog", "Dog walk"],
    ["weekend", "Weekend"],
    ["sleep", "Asleep"],
    ["spotify", "New song"],
    ["theme", "Theme"],
    ["sound", "Sound"],
    ["reading", "Reading"],
    ["work", "Working"],
  ]) {
    await pickScene(label);
    await expect(page.locator(`[data-island-scene="${option}"]`)).toBeVisible();
  }
  await pickScene("New song");
  await expect(page.getByText("In the End", { exact: true })).toBeVisible();
  await pickScene("Reading");
  await expect(page.getByRole("button", { name: "Reading 64%" })).toBeVisible();
});

test("an agent turn advances through its first three poses and stops", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/preview/ai-orb-face");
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
});

test("vinyl and sticker have keyboard interactions, reset, and opt-in sound", async ({
  page,
}) => {
  await page.setViewportSize({ height: 760, width: 375 });
  await page.goto("/preview/breakable-vinyl");
  const record = page.locator("[data-vinyl-state]");
  const reset = page.getByRole("button", { name: "Reset" });
  const sound = page.getByRole("button", { name: "Sound" });
  await expect(sound).toHaveCount(0);
  await page.getByRole("button", { name: "Options" }).click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page
    .getByRole("button", { name: "Pull out the record" })
    .press("Enter");
  await expect(record).toHaveAttribute("data-vinyl-state", "free");
  await page.getByRole("button", { name: "Break the record" }).press("Enter");
  await expect(record).toHaveAttribute("data-vinyl-state", "broken");
  await reset.click();
  await expect(record).toHaveAttribute("data-vinyl-state", "sleeved");
  await page.goto("/preview/peelable-sticker");
  await page.getByRole("button", { name: "Options" }).click();
  const photo = page.getByRole("button", { name: "Turn the photo over" });
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await photo.press("Enter");
  await expect(photo).toHaveAttribute("aria-pressed", "true");
  await reset.click();
  await expect(photo).toHaveAttribute("aria-pressed", "false");
});

test("the vinyl can be moved past its old inner card in the docs canvas", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/docs/components/breakable-vinyl");

  const frame = page.frameLocator('iframe[title="Breakable Vinyl preview"]');
  const canvas = frame.locator("[data-experiment-canvas]");
  const disc = frame.locator("[data-vinyl-disc]");
  await expect(canvas).toBeVisible();
  await expect
    .poll(() =>
      canvas.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return (
          Math.abs(rect.width - window.innerWidth) +
          Math.abs(rect.height - window.innerHeight)
        );
      })
    )
    .toBeLessThanOrEqual(2);

  const pull = frame.getByRole("button", { name: "Pull out the record" });
  await pull.press("Enter");
  await expect(frame.locator("[data-vinyl-state]")).toHaveAttribute(
    "data-vinyl-state",
    "free"
  );
  const start = await disc.boundingBox();
  const area = await canvas.boundingBox();
  if (!(start && area)) {
    throw new Error("Disc or canvas did not render");
  }
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;
  const targetY = area.y + 105;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, targetY, { steps: 26 });
  await expect
    .poll(() =>
      disc.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2
        );
        return Boolean(hit && element.contains(hit) && box.y < 150);
      })
    )
    .toBe(true);
  await page.mouse.move(x, area.y - 20, { steps: 16 });
  await page.mouse.up();
  await expect
    .poll(() =>
      disc.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const centre = rect.y + rect.height / 2;
        return centre > 0 && centre < window.innerHeight;
      })
    )
    .toBe(true);
});

test("the options select keeps focus and updates the demo scene", async ({
  page,
}) => {
  await page.goto("/preview/dynamic-island");
  await page.getByRole("button", { name: "Options" }).click();
  const controls = page.getByRole("group", { name: "Controls" });
  const select = controls.getByRole("combobox", { name: "Island scene" });
  await expect(select).toBeFocused();
  await select.click();
  await page.getByRole("option", { exact: true, name: "Dog walk" }).click();
  await expect(select).toHaveText("Dog walk");
  await expect(page.locator('[data-island-scene="dog"]')).toBeVisible();
});

test("the options button grows from the bottom-right without moving its anchor", async ({
  page,
}) => {
  await page.setViewportSize({ height: 760, width: 375 });
  await page.goto("/preview/dynamic-island");
  const trigger = page.getByRole("button", { name: "Options" });
  const shell = page.locator("[data-demo-options-island]");
  const select = page.getByRole("combobox", { name: "Island scene" });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(select).toHaveCount(0);
  const compact = await shell.boundingBox();
  if (!compact) {
    throw new Error("Options button did not render");
  }
  expect(compact.x + compact.width).toBeCloseTo(359, 0);
  expect(compact.y + compact.height).toBeCloseTo(736, 0);
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(select).toBeFocused();
  await expect
    .poll(async () => (await shell.boundingBox())?.height ?? 0)
    .toBeGreaterThan(compact.height + 45);
  const expanded = await shell.boundingBox();
  expect(expanded && expanded.x + expanded.width).toBeCloseTo(359, 0);
  expect(expanded && expanded.y + expanded.height).toBeCloseTo(736, 0);
  const button = await trigger.boundingBox();
  if (!button) {
    throw new Error("Options trigger did not render in the open panel");
  }
  await select.press("Escape");
  const movement = await trigger.evaluate(
    async (element, expected) => {
      let max = 0;
      const end = performance.now() + 260;
      while (performance.now() < end) {
        // The trigger used to move sideways while the outgoing panel left layout.
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const rect = element.getBoundingClientRect();
        max = Math.max(
          max,
          Math.abs(rect.right - expected.right),
          Math.abs(rect.bottom - expected.bottom)
        );
      }
      return max;
    },
    { bottom: button.y + button.height, right: button.x + button.width }
  );
  expect(movement).toBeLessThan(1);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("compact floats share a single height and padding at every width", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const nav = page.locator("[data-floating-island]");
  await expect(nav).toHaveCSS("height", "42px");
  await expect(nav).toHaveCSS("border-top-left-radius", "10px");
  await expect(nav.locator(".float-trigger").first()).toHaveCSS(
    "border-top-left-radius",
    "4px"
  );

  await page.goto("/preview/dynamic-island");
  const options = page.locator("[data-demo-options-island]");
  await expect(options).toHaveCSS("height", "42px");
  await expect(options).toHaveCSS("border-top-left-radius", "10px");
  await expect(options).toHaveCSS("padding-top", "4px");
  await page.setViewportSize({ height: 760, width: 375 });
  await expect(options).toHaveCSS("height", "42px");
});

test("both floats close on outside presses, including across the live demo iframe", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components/dynamic-island");
  const frame = page.frameLocator('iframe[title="Dynamic Island preview"]');
  const options = frame.getByRole("button", { name: "Options" });
  const scene = frame.getByRole("combobox", { name: "Island scene" });
  const heading = page
    .getByRole("heading", { exact: true, name: "Dynamic Island" })
    .first();

  await options.click();
  await expect(options).toHaveAttribute("aria-expanded", "true");
  await scene.click();
  await frame.getByRole("option", { exact: true, name: "Dog walk" }).click();
  await expect(options).toHaveAttribute("aria-expanded", "true");
  await frame
    .locator("[data-live-demo-preview]")
    .click({ position: { x: 35, y: 35 } });
  await expect(options).toHaveAttribute("aria-expanded", "false");

  await options.click();
  await expect(options).toHaveAttribute("aria-expanded", "true");
  await heading.click();
  await expect(options).toHaveAttribute("aria-expanded", "false");

  const nav = page.getByRole("navigation", { name: "Floating Navigation" });
  const bundle = nav.getByRole("button", { name: BUNDLE_BUTTON });
  const panel = nav.getByRole("region", { name: "Install bundle" });
  await bundle.click();
  await expect(panel).toBeVisible();
  await heading.click();
  await expect(panel).toHaveCount(0);

  await bundle.click();
  await expect(panel).toBeVisible();
  await options.click();
  await expect(panel).toHaveCount(0);
  await expect(options).toHaveAttribute("aria-expanded", "true");
});

test("float controls show official brand assets, a copy action, and three visible starter kits", async ({
  page,
}) => {
  await page.setViewportSize({ height: 760, width: 375 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (value: string) => {
          document.documentElement.dataset.clipboard = value;
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Floating Navigation" });
  await nav.getByRole("button", { name: "Package manager: pnpm" }).click();
  const manager = nav.getByRole("region", { name: "Package manager" });
  await expect(manager.locator("img:visible")).toHaveCount(4);
  await expect
    .poll(() =>
      manager
        .locator("img:visible")
        .evaluateAll((icons) =>
          icons.every(
            (icon) =>
              icon instanceof HTMLImageElement &&
              icon.naturalWidth > 0 &&
              icon.getAttribute("src")?.startsWith("/brand/package-managers/")
          )
        )
    )
    .toBe(true);

  await nav.getByRole("button", { name: "Open theme settings" }).click();
  const theme = nav.getByRole("region", { name: "Theme settings" });
  await expect(theme.locator("code")).toHaveCount(0);
  await expect(theme.getByText("Custom", { exact: true })).toHaveCount(0);
  await expect(theme.getByRole("heading", { name: "Accent" })).toHaveCount(0);
  await expect(theme.getByRole("button", { name: "Reset accent" })).toHaveCount(
    0
  );
  const accents = theme.getByRole("group", { name: "Accent color" });
  await expect(accents.getByRole("button")).toHaveCount(6);
  await expect(accents.getByRole("button", { name: "Candy" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  const indigo = accents.getByRole("button", { name: "Indigo" });
  await indigo.click();
  await expect(indigo).toHaveAttribute("aria-pressed", "true");
  await expect(theme.getByText("Indigo", { exact: true })).toHaveCount(0);
  await theme.getByRole("button", { name: "Copy install command" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-clipboard",
    "npx shadcn@latest add https://smoothui.dev/r/theme.json"
  );
  await expect
    .poll(async () => (await theme.boundingBox())?.height ?? 999)
    .toBeLessThan(205);

  await nav.getByRole("button", { name: BUNDLE_BUTTON }).click();
  const bundle = nav.getByRole("region", { name: "Install bundle" });
  const kits = bundle.getByRole("group", { name: "Starter kits" });
  const allKits = kits.getByRole("button");
  await expect(
    bundle.getByRole("heading", { name: "Install bundle" })
  ).toHaveCount(0);
  await expect(bundle.getByText("Your bundle is empty")).toBeVisible();
  await expect(allKits).toHaveCount(3);
  expect(
    new Set(
      await allKits.evaluateAll((buttons) =>
        buttons.map((button) => Math.round(button.getBoundingClientRect().top))
      )
    ).size
  ).toBe(1);
  await expect
    .poll(async () => (await bundle.boundingBox())?.height ?? 999)
    .toBeLessThan(180);
  const ios = kits.getByRole("button", { name: "iOS feel" });
  await ios.click();
  await expect(ios).toHaveAttribute("aria-pressed", "true");
  await expect(bundle.getByText("Selected (5)", { exact: true })).toBeVisible();
  await expect(bundle.getByText("Your bundle is empty")).toHaveCount(0);
});

test("component docs use full-width veils and the portfolio viewport toolbar", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1100 });
  await page.goto("/docs/components/breakable-vinyl");
  const viewport = page.getByRole("radiogroup", { name: "Preview viewport" });
  const desktop = viewport.getByRole("radio", { name: "Desktop width" });
  await expect(desktop).toBeChecked();
  await expect(page.locator(".preview-measure-stage")).toHaveCSS(
    "box-shadow",
    "none"
  );
  const readingSurface = await page
    .locator(".split-reading-info")
    .evaluate(
      (element) => getComputedStyle(element, "::before").backgroundColor
    );
  await expect(page.locator("#nd-sidebar")).toHaveCSS(
    "background-color",
    readingSurface
  );
  await expect(viewport.locator("..")).toHaveClass(PORTFOLIO_SURFACE);
  const previewDock = await viewport.locator("..").boundingBox();
  expect(previewDock?.width).toBeLessThan(200);
  const bottomDock = await page.locator("[data-floating-island]").boundingBox();
  const options = page
    .frameLocator('iframe[title="Breakable Vinyl preview"]')
    .locator("[data-demo-options-island]");
  await expect(options).toBeVisible();
  expect(previewDock?.height).toBe(42);
  expect((await options.boundingBox())?.height).toBe(previewDock?.height);
  expect(bottomDock?.height).toBe(previewDock?.height);

  const bounds = await page.locator(".reading-veil-top").evaluate((veil) => {
    const left = document
      .querySelector("#nd-page")
      ?.getBoundingClientRect().left;
    const stage = document
      .querySelector('iframe[title="Breakable Vinyl preview"]')
      ?.closest(".frame-box")
      ?.getBoundingClientRect().left;
    const top = veil.getBoundingClientRect();
    const bottom = document
      .querySelector(".reading-veil-bottom")
      ?.getBoundingClientRect();
    return {
      bottomLeft: bottom?.left,
      bottomRight: bottom?.right,
      left,
      stage,
      topLeft: top.left,
      topRight: top.right,
    };
  });
  expect(bounds.topLeft).toBeCloseTo(bounds.left ?? -100, 0);
  expect(bounds.topRight).toBeCloseTo(bounds.stage ?? -100, 0);
  expect(bounds.topLeft).toBe(bounds.bottomLeft);
  expect(bounds.topRight).toBe(bounds.bottomRight);
  await expect(
    page.locator('.split-reading-content span[class*="-left-4"]')
  ).toHaveCount(0);

  const mobile = viewport.getByRole("radio", { name: "Mobile width" });
  await mobile.click();
  await expect(mobile).toBeChecked();
  await expect
    .poll(async () => (await options.boundingBox())?.height)
    .toBe(previewDock?.height);
  await page.getByRole("button", { exact: true, name: "Code" }).click();
  await expect(page.locator(".reading-veil")).toHaveCount(0);
  await expect(page.locator(".split-reading-info")).toHaveCount(0);
});

test("component docs show viewport rulers only when the iframe narrows", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components/breakable-vinyl");
  const ruler = page.locator("[data-preview-guides]");
  const frame = page.locator('iframe[title="Breakable Vinyl preview"]');
  const viewport = page.getByRole("radiogroup", { name: "Preview viewport" });
  await expect(ruler).toHaveCount(0);
  await viewport.getByRole("radio", { name: "Mobile width" }).click();
  await expect(ruler).toBeVisible();
  await expect(ruler).toHaveText("390 px");
  const mobileWidth = await frame.boundingBox();
  const rulerWidth = await ruler.boundingBox();
  expect(mobileWidth?.width).toBe(390);
  expect(rulerWidth?.width).toBe(mobileWidth?.width);
  expect(rulerWidth?.x).toBe(mobileWidth?.x);
  expect(
    await ruler.evaluate((element) => getComputedStyle(element).pointerEvents)
  ).toBe("none");

  await viewport.getByRole("radio", { name: "Tablet width" }).click();
  await expect(ruler).toBeHidden();
  await page.getByRole("button", { name: "Preview full width" }).click();
  await expect(ruler).toBeVisible();
  await expect(ruler).toHaveText("768 px");
  expect((await frame.boundingBox())?.width).toBe(768);
});

test("component docs keep install commands and props usable on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (value: string) => {
          document.documentElement.dataset.clipboard = value;
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto("/docs/components/breakable-vinyl");
  const installer = page
    .getByRole("group", { name: "Install CLI" })
    .locator("../..");
  await expect(installer.locator("code")).toHaveText(
    "npx smoothui-cli add breakable-vinyl"
  );
  const highlighted = installer.locator('code span[style*="--shiki"]');
  await expect(highlighted.first()).toBeVisible();
  const colors = await highlighted.evaluateAll((tokens) =>
    tokens.map((token) => getComputedStyle(token).color)
  );
  expect(new Set(colors).size).toBeGreaterThan(1);
  const tabSurface = installer
    .getByRole("group", { name: "Install CLI" })
    .locator("..");
  const tabColor = await tabSurface.evaluate(
    (el) => getComputedStyle(el).backgroundColor
  );
  expect(tabColor).toBe(
    await installer.evaluate((el) => getComputedStyle(el).backgroundColor)
  );
  expect((await installer.boundingBox())?.height).toBeLessThan(90);
  const shadcn = installer.getByRole("button", { name: "shadcn CLI" });
  const managers = installer.getByRole("combobox", { name: "Package manager" });
  await expect(managers).toHaveCount(0);
  await shadcn.click();
  const selection = shadcn.locator("[data-install-selection]");
  await expect(selection).toBeVisible();
  await expect(selection).toHaveCSS("border-top-width", "1px");
  await expect(selection).toHaveCSS("box-shadow", "none");
  await expect(installer).toHaveCSS("box-shadow", "none");
  await expect(managers.locator("option")).toHaveCount(4);
  expect((await managers.boundingBox())?.x).toBeGreaterThan(
    (await shadcn.boundingBox())?.x ?? 999
  );
  await managers.selectOption("bun");
  expect((await installer.boundingBox())?.height).toBeLessThan(90);
  const copy = installer.getByRole("button", { name: "Copy install command" });
  expect(
    await copy.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderTopWidth, style.boxShadow];
    })
  ).toEqual(["rgba(0, 0, 0, 0)", "0px", "none"]);
  await copy.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-clipboard",
    "bunx shadcn add @smoothui/breakable-vinyl"
  );
  const editions = installer.getByRole("combobox", {
    name: "Registry edition",
  });
  await expect(editions).toHaveValue("standard");
  await editions.selectOption("ui-sdk");
  await expect(installer.locator("code")).toHaveText(
    "bunx shadcn add @smoothui-sdk/breakable-vinyl"
  );
  await expect(
    installer.getByRole("link", { name: "Set up the UI SDK registry" })
  ).toHaveAttribute("href", "/docs/guides/ui-sdk");
  await editions.selectOption("standard");
  await expect(installer.locator("code")).toHaveText(
    "bunx shadcn add @smoothui/breakable-vinyl"
  );
  expect((await installer.boundingBox())?.height).toBeLessThan(90);
  const props = page.locator("[data-docs-props]");
  const disclosure = page.locator("[data-props-disclosure]");
  const trigger = disclosure.locator("summary");
  await expect(trigger).toBeVisible();
  await expect(props).toBeHidden();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(props).toBeVisible();
  await expect(props).toHaveCSS("box-shadow", "none");
  await expect(page.locator("#props a")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)"
  );
  await expect(props.getByText("Type", { exact: true }).first()).toBeVisible();
  const className = props.getByRole("button", { name: CLASS_NAME_PROP });
  await className.click();
  await expect(className).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390
  );
  await trigger.click();
  await expect(props).toBeHidden();
});

test("component docs keep Markdown above installation and render a responsive Pele diagram", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/docs/components/ai-orb-face");
  const copy = page.getByRole("button", { exact: true, name: "Copy Markdown" });
  const install = page.getByRole("heading", {
    exact: true,
    name: "Installation",
  });
  await expect(copy).toBeVisible();
  await expect(install).toBeVisible();
  expect((await copy.boundingBox())?.y).toBeLessThan(
    (await install.boundingBox())?.y ?? 0
  );

  const diagram = page.getByRole("img", {
    name: "Agent turn: listening, thinking, speaking, then done, review, or blocked",
  });
  await expect(diagram.locator("svg")).toBeVisible();
  await expect(diagram.locator("svg")).toContainText("Blocked");
  expect((await diagram.locator("svg").boundingBox())?.width).toBeLessThan(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390
  );
  await expect(
    page.getByText("companion.tsx", { exact: true }).first()
  ).toBeVisible();
});

test("component docs Examples use the Options island and switch the real iframe scene", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/docs/components/siri-orb");
  const trigger = page.getByRole("button", { exact: true, name: "Examples" });
  const shell = page.locator("[data-demo-options-island]");
  const control = page.getByRole("combobox", { exact: true, name: "Scene" });
  const mesh = page
    .frameLocator('iframe[title="Siri Orb preview"]')
    .locator(".siri-orb");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(shell).toHaveCSS("height", "42px");
  await expect(control).toHaveCount(0);
  await expect(mesh).toBeVisible();
  const initialFilter = await mesh.evaluate(
    (orb) => getComputedStyle(orb).filter
  );
  await trigger.press("Enter");
  await expect(control).toBeFocused();
  await control.click();
  await page.getByRole("option", { exact: true, name: "Error" }).click();
  await expect
    .poll(() => mesh.evaluate((orb) => getComputedStyle(orb).filter))
    .not.toBe(initialFilter);
  await control.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(control).toHaveCount(0);
  await trigger.click();
  await expect(control).toHaveValue("Error");
  await mesh.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.locator("#thinking").evaluate((heading) => {
    window.scrollBy(0, heading.getBoundingClientRect().top - 320);
  });
  await trigger.click();
  await expect(control).toHaveValue("Thinking");
});

for (const { route, scene } of [
  { route: "/docs/components/orb", scene: "Glass" },
  { route: "/docs/primitives/badge", scene: "Status" },
  { route: "/docs/primitives/tabs", scene: "Pill" },
]) {
  test(`docs audit: ${route} uses the shared Examples island`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 900, width: 1440 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    const trigger = page.getByRole("button", { exact: true, name: "Examples" });
    const control = page.getByRole("combobox", { exact: true, name: "Scene" });
    await expect(trigger).toHaveCount(1);
    await expect(control).toHaveCount(0);
    await trigger.click();
    await expect(control).toBeFocused();
    await control.click();
    await page.getByRole("option", { exact: true, name: scene }).click();
    await expect(control).toHaveText(scene);
  });
}

for (const slug of [
  "ai-approval",
  "breakable-vinyl",
  "peelable-sticker",
  "siri-orb",
]) {
  test(`docs audit: ${slug} has a readable diagram without horizontal overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto(`/docs/components/${slug}`);
    const figure = page.locator(".docs-article-figure");
    await expect(figure.locator("svg")).toBeVisible();
    await expect(figure.locator("figcaption")).toBeVisible();
    expect((await figure.locator("svg").boundingBox())?.width).toBeLessThan(
      390
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(390);
  });
}

test("component docs share Allo roles and use a single fluid sidebar highlight", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.goto("/docs/components/breakable-vinyl");
  const title = page.getByRole("heading", {
    exact: true,
    name: "Breakable Vinyl",
  });
  const style = await title.evaluate((element) => {
    const titleStyle = getComputedStyle(element);
    const bodyStyle = getComputedStyle(
      document.querySelector(".docs-type") ?? document.body
    );
    return {
      body: bodyStyle.fontOpticalSizing,
      bodyFont: bodyStyle.fontFamily,
      title: titleStyle.fontVariationSettings,
      titleFont: titleStyle.fontFamily,
    };
  });
  expect(style.title).toContain('"opsz" 32');
  expect(style.body).toBe("auto");
  expect(style.titleFont).toBe(style.bodyFont);

  const sidebar = page.locator("#nd-sidebar");
  const highlight = sidebar.locator('[data-slot="fluid-hover-highlight"]');
  await sidebar
    .getByRole("link", { exact: true, name: "Breakable Vinyl" })
    .hover();
  await expect(highlight).toBeVisible();
  await highlight.evaluate((node) => {
    node.setAttribute("data-test-original", "true");
  });
  await sidebar
    .getByRole("link", { exact: true, name: "Peelable Sticker" })
    .hover();
  await expect(highlight).toHaveAttribute("data-test-original", "true");
  await title.hover();
  await expect(highlight).toHaveCount(0);
});

test("component docs footer and sidebar follow the selected accent", async ({
  page,
}) => {
  await page.setViewportSize({ height: 900, width: 1440 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/docs/components/breakable-vinyl");
  const footerLink = page
    .locator(".split-reading")
    .getByRole("link", { exact: true, name: "wingtics.com" });
  await footerLink.hover();
  const initial = await footerLink.evaluate((el) => getComputedStyle(el).color);
  const nav = page.getByRole("navigation", { name: "Floating Navigation" });
  await nav.getByRole("button", { name: "Open theme settings" }).click();
  await nav.getByRole("button", { exact: true, name: "Orange" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-custom-accent", "");
  const active = page
    .locator("#nd-sidebar")
    .getByRole("link", { exact: true, name: "Breakable Vinyl" });
  await footerLink.hover();
  await expect
    .poll(async () => {
      const ink = await active.evaluate((el) => getComputedStyle(el).color);
      return (
        ink !== initial &&
        ink === (await footerLink.evaluate((el) => getComputedStyle(el).color))
      );
    })
    .toBe(true);
});
