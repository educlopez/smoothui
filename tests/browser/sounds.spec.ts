import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("the library previews and exports original sounds", async ({ page }) => {
  await page.goto("/sounds");
  await expect(
    page.getByRole("heading", { name: "Sound effects" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { exact: true, name: "Classic" }),
  ).toBeVisible();
  await page.getByRole("button", { exact: true, name: "Foley" }).click();
  const samples = await page
    .getByRole("link", { name: /^Download .+ WAV$/ })
    .all();
  expect(samples).toHaveLength(18);
  for (const sample of samples) {
    const src = await sample.getAttribute("href");
    expect(src).toMatch(/^\/sounds\/(?:foley|switches)\/[a-z0-9-]+\.wav$/);
    if (!src) {
      throw new Error("Missing Foley sample");
    }
    const response = await page.request.get(src);
    expect(response.ok()).toBe(true);
    const bytes = await response.body();
    expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
    expect(bytes.readUInt32LE(24)).toBe(44_100);
    expect(bytes.length).toBeGreaterThan(4000);
  }
  await page.getByRole("button", { exact: true, name: "Glass" }).press("Enter");
  await expect(
    page.getByRole("heading", { exact: true, name: "Glass" }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Press WAV" }).click();
  const wav = await download;
  expect(wav.suggestedFilename()).toBe("smoothui-glass-press-take-2.wav");
  const file = await wav.path();
  if (!file) {
    throw new Error("Missing WAV export");
  }
  const bytes = await readFile(file);
  expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
  expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
  expect(bytes.readUInt32LE(24)).toBe(44_100);
  expect(bytes.subarray(44).some((value) => value !== 0)).toBe(true);
  await page.getByRole("button", { exact: true, name: "Classic" }).click();
  await expect(
    page.getByRole("link", { name: "Download Celebration WAV" }),
  ).toHaveAttribute("href", "/sounds/celebration.wav");
  const classic = page.getByRole("link", { name: /^Download .+ WAV$/ });
  await expect(classic).toHaveCount(18);
  const additions = await page.locator('a[href^="/sounds/classic/"]').all();
  expect(additions).toHaveLength(8);
  for (const addition of additions) {
    const src = await addition.getAttribute("href");
    if (!src) {
      throw new Error("Missing Classic sample path");
    }
    const response = await page.request.get(src);
    expect(response.ok()).toBe(true);
    const sampleBytes = await response.body();
    expect(sampleBytes.toString("ascii", 8, 12)).toBe("WAVE");
    expect(sampleBytes.readUInt32LE(24)).toBe(44_100);
  }
  const search = page.getByRole("searchbox", {
    name: "Search sounds in this collection",
  });
  await search.fill("movement");
  await expect(classic).toHaveCount(3);
  await search.fill("not-a-sound");
  await expect(page.getByText("No sounds match this view.")).toBeVisible();
  await page.getByRole("button", { exact: true, name: "Foley" }).click();
  await expect(search).toHaveValue("");
  await expect(classic).toHaveCount(18);
});

test("demos stay silent until enabled and follow preference changes in an open embed", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/sounds/foley/")) {
        const root = document.documentElement;
        root.dataset.foleyStarts = String(
          Number(root.dataset.foleyStarts ?? 0) + 1,
        );
      }
      return play.apply(this);
    };
    const { start } = OscillatorNode.prototype;
    OscillatorNode.prototype.start = function (...args) {
      const root = document.documentElement;
      root.dataset.soundStarts = String(
        Number(root.dataset.soundStarts ?? 0) + 1,
      );
      return start.apply(this, args);
    };
  });
  await page.goto("/sounds");
  await page.getByRole("button", { exact: true, name: "Studio" }).click();
  await expect(
    page.getByRole("button", { name: "Use in SmoothUI" }),
  ).toBeVisible();
  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.id = "sound-test-preview";
    frame.src = "/preview/number-flow?embed=1";
    frame.style.height = "380px";
    document.body.append(frame);
  });
  const preview = page.frameLocator("#sound-test-preview");
  const control = preview.getByRole("button", { name: "Increase number" });
  await control.click();
  const root = preview.locator("html");
  await expect(root).not.toHaveAttribute("data-sound-starts", /.+/);

  await page.getByRole("button", { name: "Use in SmoothUI" }).click();
  await expect(
    page.getByRole("button", { name: "Active in SmoothUI" }),
  ).toBeVisible();
  await expect
    .poll(async () => {
      await control.click();
      return Number(await root.getAttribute("data-sound-starts"));
    })
    .toBeGreaterThan(0);

  await page
    .getByRole("button", { name: "Mute interface sounds" })
    .filter({ hasText: "Mute interface sounds" })
    .click();
  await expect(
    page.getByRole("button", { name: "Enable interface audio" }),
  ).toBeVisible();
  const played = await root.getAttribute("data-sound-starts");
  await control.click();
  await expect(root).toHaveAttribute("data-sound-starts", played ?? "");

  await page.getByRole("button", { exact: true, name: "Foley" }).click();
  await page.getByRole("button", { name: "Use in SmoothUI" }).click();
  await expect
    .poll(async () => {
      await control.click();
      return Number(await root.getAttribute("data-foley-starts"));
    })
    .toBeGreaterThan(0);
});

test("the home sampler loads audio only after an explicit play", async ({
  page,
}) => {
  const requested: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/sounds/foley/")) {
      requested.push(request.url());
    }
  });
  await page.goto("/");
  const sampler = page.getByRole("region", {
    name: "Give the gesture a sound.",
  });
  await expect(
    sampler.getByRole("link", { name: "Explore all sounds" }),
  ).toHaveAttribute("href", "/sounds");
  expect(requested).toHaveLength(0);
  await sampler
    .getByRole("button", { name: "Play a press from Foley" })
    .click();
  await expect
    .poll(() => requested.some((url) => url.endsWith("/press.wav")))
    .toBe(true);
});

test("the floating Sound panel changes the shared collection without unmuting", async ({
  page,
}) => {
  await page.goto("/sounds");
  const nav = page.getByRole("navigation", { name: "Floating Navigation" });
  const trigger = nav.getByRole("button", { name: /^Sound settings:/ });
  const panel = nav.getByRole("region", {
    exact: true,
    name: "Sound settings",
  });
  await expect(trigger).toHaveAccessibleName("Sound settings: Classic (muted)");
  await trigger.press("Enter");
  await expect(panel).toBeVisible();
  await expect(panel).toBeFocused();
  const covers = panel
    .getByRole("group", { name: "Collection" })
    .getByRole("button");
  await expect(covers).toHaveCount(5);
  await expect(covers).toHaveText(["", "", "", "", ""]);
  const rows = await covers.evaluateAll((buttons) =>
    buttons.map((button) => Math.round(button.getBoundingClientRect().top)),
  );
  expect(new Set(rows).size).toBe(1);
  await expect(
    panel.getByRole("button", { exact: true, name: "Classic" }),
  ).toHaveAttribute("aria-pressed", "true");

  const toggle = panel.getByRole("switch", { name: "Interface sounds" });
  await panel.getByRole("button", { exact: true, name: "Glass" }).click();
  await expect(trigger).toHaveAccessibleName("Sound settings: Glass (muted)");
  await expect(toggle).not.toBeChecked();
  await toggle.press("Space");
  await expect(toggle).toBeChecked();
  await expect(trigger).toHaveAccessibleName("Sound settings: Glass");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await page.getByRole("button", { exact: true, name: "Glass" }).click();
  await expect(
    page.getByRole("button", { name: "Active in SmoothUI" }),
  ).toBeVisible();
  await page.reload();
  await expect(trigger).toHaveAccessibleName("Sound settings: Glass");
  await trigger.click();
  await toggle.click();
  await expect(trigger).toHaveAccessibleName("Sound settings: Glass (muted)");
});

test("the UI and previews share the collection, with Classic as the default", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/sounds/")) {
        const { dataset } = document.documentElement;
        const path = new URL(this.src).pathname;
        dataset.soundPaths = `${dataset.soundPaths ?? ""} ${path}`.trim();
      }
      return play.apply(this);
    };
  });
  await page.goto("/sounds");
  const root = page.locator("html");
  const favorite = page.getByRole("button", { exact: true, name: "Favorites" });
  await favorite.click();
  await expect(root).not.toHaveAttribute("data-sound-paths", /.+/);
  await page
    .getByRole("button", { exact: true, name: "Enable interface audio" })
    .click();
  await expect(root).toHaveAttribute(
    "data-sound-paths",
    "/sounds/toggle_on.wav",
  );
  await expect(
    page.getByRole("button", { name: "Active in SmoothUI" }),
  ).toBeVisible();

  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.id = "shared-sound-preview";
    frame.src = "/preview/slider?embed=1";
    frame.style.height = "250px";
    document.body.append(frame);
  });
  const demo = page.frameLocator("#shared-sound-preview");
  const control = demo.getByRole("slider", { name: "Volume" });
  const demoRoot = demo.locator("html");
  await expect
    .poll(async () => {
      await control.press("ArrowRight");
      return await demoRoot.getAttribute("data-sound-paths");
    })
    .toMatch(/\/sounds\/classic\/slide\.wav/);

  await page.getByRole("button", { exact: true, name: "Foley" }).click();
  await page
    .getByRole("button", { exact: true, name: "Use in SmoothUI" })
    .click();
  await expect
    .poll(async () => {
      await favorite.click();
      return await root.getAttribute("data-sound-paths");
    })
    .toMatch(/\/sounds\/foley\/toggle-(on|off)\.wav/);
  await expect
    .poll(async () => {
      await control.press("ArrowRight");
      return await demoRoot.getAttribute("data-sound-paths");
    })
    .toMatch(/\/sounds\/foley\/slide\.wav/);

  await page.evaluate(() => {
    const frame = document.getElementById("shared-sound-preview");
    if (frame instanceof HTMLIFrameElement) {
      frame.src = "/preview/animated-file-upload?embed=1";
    }
  });
  const files = demo.locator('input[type="file"]');
  await expect
    .poll(async () => {
      await files.setInputFiles({
        buffer: Buffer.from("invalid"),
        mimeType: "text/plain",
        name: "notes.txt",
      });
      return await demoRoot.getAttribute("data-sound-paths");
    })
    .toMatch(/\/sounds\/foley\/error\.wav/);
  await expect(demo.getByText("This file type is not accepted.")).toBeVisible();
});

test("all collections rotate takes without immediate repeats", async ({
  page,
}) => {
  await page.goto("/sounds");
  await expect(
    page.getByRole("button", { exact: true, name: "Switches" }),
  ).toHaveCount(0);

  for (const [collection, name] of [
    ["Foley", "Press"],
    ["Studio", "Press"],
    ["Glass", "Press"],
    ["Arcade", "Press"],
    ["Classic", "Button"],
  ]) {
    await page.getByRole("button", { exact: true, name: collection }).click();
    const row = page.getByRole("listitem").filter({
      has: page.getByRole("button", { exact: true, name: `Play ${name}` }),
    });
    let previous: string | null = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await row.getByRole("button", { name: `Play ${name}` }).click();
      const take = await row.getAttribute("data-sound-take");
      expect(take).toMatch(/^[1-3]$/);
      expect(take).not.toBe(previous);
      previous = take;
    }
  }

  for (const [collection, name, key] of [
    ["Foley", "Felt Key", "felt"],
    ["Classic", "Rocker", "rocker"],
  ]) {
    await page.getByRole("button", { exact: true, name: collection }).click();
    for (const [phase, suffix] of [
      ["Press", "down"],
      ["Release", "up"],
    ]) {
      const row = page.getByRole("listitem").filter({
        has: page.getByRole("button", {
          exact: true,
          name: `Play ${name} ${phase}`,
        }),
      });
      const link = row.getByRole("link");
      const button = row.getByRole("button", { name: `Play ${name} ${phase}` });
      await button.press("Enter");
      const first = await link.getAttribute("href");
      await button.click();
      const second = await link.getAttribute("href");
      expect(first).not.toBe(second);
      for (const src of [first, second]) {
        expect(src).toMatch(
          new RegExp(`^/sounds/switches/${key}-${suffix}-[12]\\.wav$`),
        );
        if (!src) {
          throw new Error("Missing take download");
        }
        const response = await page.request.get(src);
        expect(response.ok()).toBe(true);
        const bytes = await response.body();
        expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
      }
    }
  }

  await page
    .getByRole("button", { exact: true, name: "Favorite Button" })
    .click();
  await page.getByRole("button", { exact: true, name: "Favorites" }).click();
  await expect(
    page.getByRole("link", { name: /^Download .+ WAV$/ }),
  ).toHaveCount(1);
});
