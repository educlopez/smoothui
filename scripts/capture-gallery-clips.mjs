import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { recipes } from "./gallery-clip-recipes.mjs";

const OUTPUT = new URL("../apps/docs/public/catalogue/", import.meta.url);
const MANIFEST = new URL(
  "../apps/docs/lib/gallery-clips.json",
  import.meta.url,
);
const BASE = process.env.DOCS_URL || "http://127.0.0.1:3079";
const SIZE = { height: 360, width: 480 };
const WIDE_SIZE = { height: 720, width: 960 };
const FRAME_MS = 78;
const ASSET_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const INTERACTIVE_BLOCK = /^block-(faq|testimonials)-/;
const primitiveMeta = new URL(
  "../apps/docs/content/docs/primitives/meta.json",
  import.meta.url,
);
const primitives = new Set(
  JSON.parse(readFileSync(primitiveMeta, "utf8")).pages,
);
const args = process.argv.slice(2);
const status = args.includes("--status");
const force = args.includes("--force");
const slugs = args.filter((arg) => arg !== "--force");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function run(command, values) {
  const result = spawnSync(command, values, {
    encoding: "utf8",
    timeout: 6500,
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.error?.message || command);
  }
}

async function clickFollowups(page, recipe) {
  for (const step of recipe.thenClicks ??
    (recipe.thenClick ? [recipe.thenClick] : [])) {
    await sleep(step.delay);
    if (step.key) {
      await page.keyboard.press(step.key);
      continue;
    }
    const target = step.selector
      ? page.locator(step.selector).first()
      : page
          .getByRole(step.role ?? "button", { exact: true, name: step.name })
          .first();
    if (step.dragPath) {
      await dragGesture(page, step, target);
    } else if (step.fill !== undefined) {
      await target.fill(step.fill, { timeout: 1100 });
    } else if (step.hover) {
      await target.hover({ position: step.position, timeout: 1100 });
    } else {
      await target.click({ timeout: 1100 });
    }
  }
}

async function dragGesture(page, recipe, target) {
  const box = await target.boundingBox({ timeout: 1100 });
  if (!box) {
    throw new Error("No object to drag");
  }
  const x = box.x + box.width * (recipe.startX ?? 0.62);
  const y = box.y + box.height * (recipe.startY ?? 0.55);
  const path = recipe.dragPath ?? [
    { dx: recipe.dx ?? 72, dy: recipe.dy ?? -52 },
  ];
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    for (const point of path) {
      // Resolve each waypoint only after the previous hover opens its pane.
      const waypoint = point.selector
        ? await page
            .locator(point.selector)
            .first()
            .boundingBox({ timeout: 1250 })
        : undefined;
      if (point.selector && !waypoint) {
        throw new Error(`Missing waypoint: ${point.selector}`);
      }
      const toX = waypoint ? waypoint.x + waypoint.width / 2 : x + point.dx;
      const toY = waypoint ? waypoint.y + waypoint.height / 2 : y + point.dy;
      await page.mouse.move(toX, toY, { steps: 14 });
      if (point.hold) {
        await sleep(point.hold);
      }
    }
  } finally {
    await page.mouse.up();
  }
}

async function act(page, recipe) {
  const target = recipe.selector
    ? page.locator(recipe.selector).first()
    : page
        .getByRole(recipe.role ?? "button", { name: recipe.name })
        .filter({ visible: true })
        .first();

  switch (recipe.kind) {
    case "block": {
      const stage = page.locator("[data-gallery-capture]");
      const triggers = stage
        .locator(
          'button[aria-expanded="false"], button[aria-label="Next slide"]',
        )
        .filter({ visible: true });
      if (recipe.useTrigger && (await triggers.count()) > 0) {
        await triggers.first().click({ timeout: 1100 });
        break;
      }
      const top = await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      if (top > 60) {
        await page.mouse.move(480, 450);
        await page.mouse.wheel(0, Math.min(450, top));
      }
      break;
    }
    case "attachFiles": {
      const fixture = new URL(
        `../apps/docs/public/examples/gallery-art/${recipe.fixture}`,
        import.meta.url,
      );
      await target.setInputFiles(fileURLToPath(fixture), { timeout: 1300 });
      await clickFollowups(page, recipe);
      break;
    }
    case "curvedTabs": {
      for (const label of recipe.labels) {
        const path = page
          .getByRole("tab", { exact: true, name: label })
          .locator("[data-corner-hit]");
        const { x, y } = await path.evaluate((element) => {
          const point = element.getPointAtLength(
            element.getTotalLength() * Number(element.dataset.cornerHit),
          );
          const screen = point.matrixTransform(element.getScreenCTM());
          return { x: screen.x, y: screen.y };
        });
        await page.mouse.move(x, y, { steps: 12 });
        await sleep(190);
        await page.mouse.click(x, y);
        await sleep(420);
      }
      break;
    }
    case "paperToss":
      await dragGesture(page, { dragPath: recipe.missPath }, target);
      await page.locator('[data-paper-phase="ready"]').waitFor({
        timeout: 1750,
      });
      await sleep(180);
      await dragGesture(page, recipe, target);
      break;
    case "click":
      if (recipe.beforeHovers) {
        await clickFollowups(page, { thenClicks: recipe.beforeHovers });
      }
      await target.click({ timeout: 1100 });
      await clickFollowups(page, recipe);
      break;
    case "focus":
      await target.focus({ timeout: 1400 });
      break;
    case "rightClick":
      await target.click({ button: "right", timeout: 1100 });
      break;
    case "reflow": {
      const frame = page.locator("[data-responsive-block]");
      await frame
        .contentFrame()
        .locator("#poster-root, [data-live-demo-preview]")
        .waitFor({ timeout: 2400 });
      await frame.evaluate((node) => {
        node.style.width = "430px";
      });
      break;
    }
    case "draw": {
      await page
        .getByRole("button", { exact: true, name: recipe.name })
        .click({ timeout: 1100 });
      const box = await page
        .locator(recipe.selector)
        .boundingBox({ timeout: 1100 });
      if (!box) {
        throw new Error("Drawing surface not visible");
      }
      await page.mouse.move(
        box.x + box.width * 0.25,
        box.y + box.height * 0.32,
      );
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width * 0.62,
        box.y + box.height * 0.64,
        { steps: 14 },
      );
      await page.mouse.up();
      break;
    }
    case "hover":
      await target.hover({ position: recipe.hoverAt, timeout: 1100 });
      await clickFollowups(page, recipe);
      break;
    case "hoverText":
      await page
        .getByText(recipe.name, { exact: true })
        .first()
        .hover({ timeout: 1100 });
      break;
    case "sweep": {
      const box = await page
        .getByRole("button", { name: recipe.name })
        .first()
        .boundingBox({ timeout: 1100 });
      if (!box) {
        throw new Error("No magnetic button");
      }
      for (const [horizontal, vertical] of [
        [0.12, 0.2],
        [0.8, 0.3],
        [0.72, 0.77],
        [0.2, 0.8],
      ]) {
        await page.mouse.move(
          box.x + box.width * horizontal,
          box.y + box.height * vertical,
          { steps: 5 },
        );
        await sleep(145);
      }
      await page.mouse.move(8, 8);
      break;
    }
    case "type":
      await page
        .locator(
          recipe.selector ??
            'textarea, input[type="text"], input[type="email"], input:not([type]), [contenteditable="true"]',
        )
        .filter({ visible: true })
        .first()
        .pressSequentially(recipe.value, { delay: 48, timeout: 1600 });
      break;
    case "file":
      await page
        .locator('input[type="file"]')
        .first()
        .setInputFiles(
          {
            buffer: Buffer.from("SmoothUI preview"),
            mimeType: "application/pdf",
            name: "notes.pdf",
          },
          { timeout: 1100 },
        );
      break;
    case "key": {
      await target.focus({ timeout: 1100 });
      await page.keyboard.press(recipe.key);
      await sleep(220);
      await page.keyboard.press(recipe.key);
      break;
    }
    case "pointer": {
      const box = recipe.selector
        ? await target.boundingBox({ timeout: 1200 })
        : null;
      for (const [x, y] of [
        [115, 116],
        [302, 120],
        [352, 233],
        [173, 249],
      ]) {
        await page.mouse.move(
          box ? box.x + (x / 480) * box.width : x,
          box ? box.y + (y / 360) * box.height : y,
          { steps: 8 },
        );
        await sleep(125);
      }
      break;
    }
    case "scroll": {
      await page.mouse.move(255, 195);
      if (recipe.scrollStep) {
        for (let step = 0; step < 7; step += 1) {
          await page.mouse.wheel(0, recipe.scrollStep);
          await sleep(130);
        }
        break;
      }
      await page.mouse.wheel(0, 275);
      await sleep(350);
      await page.mouse.wheel(0, 180);
      break;
    }
    case "keypress":
      await page.locator("input").first().focus({ timeout: 1100 });
      await page.keyboard.type(recipe.name, { delay: 92 });
      break;
    case "drag":
      await dragGesture(page, recipe, target);
      await clickFollowups(page, recipe);
      break;
    default:
      throw new Error("No reviewed action");
  }
}

async function capture(page, slug, recipe, folder) {
  const response = await page.goto(
    `${BASE}/lab/gallery-cards/capture?mode=${recipe.mode ?? "example"}&scene=${slug}${recipe.variant ? `&variant=${encodeURIComponent(recipe.variant)}` : ""}`,
    {
      timeout: 8500,
      waitUntil: "domcontentloaded",
    },
  );
  if (!response?.ok()) {
    throw new Error(`HTTP ${response?.status()}`);
  }
  await page
    .locator("[data-capture-ready]")
    .waitFor({ state: "attached", timeout: 3300 });
  if (recipe.requireWebgl) {
    await page.locator("[data-gallery-capture] canvas").first().waitFor({
      timeout: 2400,
    });
  }
  if (recipe.waitForImages) {
    await page.waitForFunction(
      (selector) => {
        const images = [...document.querySelectorAll(selector)];
        return (
          images.length > 0 &&
          images.every(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          )
        );
      },
      recipe.waitForImages,
      { timeout: 4500 },
    );
  }
  if (recipe.kind === "reflow") {
    const responsive = page.locator("[data-responsive-block]");
    await responsive
      .contentFrame()
      .locator("#poster-root, [data-live-demo-preview]")
      .waitFor({ timeout: 3300 });
    if (recipe.reflowFrom) {
      await responsive.evaluate((node, width) => {
        Object.assign(node.style, {
          left: "50%",
          maxWidth: "none",
          position: "absolute",
          transform: "translateX(-50%)",
          width: `${width}px`,
        });
      }, recipe.reflowFrom);
    }
    await sleep(450);
  }
  if (recipe.zoom) {
    await page.locator("[data-gallery-capture]").evaluate((node, amount) => {
      for (const child of node.children) {
        if (child instanceof HTMLElement && !child.hidden) {
          child.style.zoom = String(amount);
        }
      }
    }, recipe.zoom);
  }

  const ms = recipe.ms ?? 2280;
  const start = performance.now();
  const frames = [];
  let interaction;
  let interactionError;
  while (performance.now() - start < ms) {
    const elapsed = performance.now() - start;
    if (
      !interaction &&
      recipe.kind !== "auto" &&
      elapsed >= (recipe.actionAt ?? 420)
    ) {
      interaction = act(page, recipe).catch((error) => {
        interactionError = error;
      });
    }
    const frame = await page.screenshot({
      scale: "device",
      timeout: 3500,
      type: "png",
    });
    frames.push(frame);
    await sleep(
      Math.max(
        0,
        start +
          frames.length * (recipe.frameMs ?? FRAME_MS) -
          performance.now(),
      ),
    );
  }
  await interaction;
  if (interactionError && !recipe.allowStill) {
    throw interactionError;
  }
  if (frames.length < 8) {
    throw new Error("Not enough frames");
  }
  if (frames[3].readUInt32BE(16) !== SIZE.width * 2) {
    throw new Error("Not HiDPI");
  }
  for (const [index, frame] of frames.entries()) {
    writeFileSync(join(folder, `${String(index).padStart(3, "0")}.png`), frame);
  }
  const details = join(folder, "motion.txt");
  const source = [
    "-framerate",
    String((frames.length * 1000) / ms),
    "-i",
    join(folder, "%03d.png"),
  ];
  run("ffmpeg", [
    "-v",
    "error",
    "-y",
    ...source,
    "-vf",
    `scale=160:120,tblend=all_mode=difference,signalstats,metadata=print:file=${details}`,
    "-an",
    "-f",
    "null",
    "-",
  ]);
  const differences = [
    ...readFileSync(details, "utf8").matchAll(
      /lavfi\.signalstats\.YAVG=([.\d]+)/g,
    ),
  ].map((match) => Number(match[1]));
  const visibleFrames = differences.filter(
    (delta) => delta > (recipe.minDelta ?? 0.028),
  ).length;
  const mp4 = join(folder, "clip.mp4");
  const webp = join(folder, "poster.webp");
  const defaultPoster =
    recipe.poster === 0 ? 0 : Math.max(0, frames.length - 3);
  const poster =
    recipe.posterAtMs === undefined
      ? defaultPoster
      : Math.min(
          frames.length - 1,
          Math.max(0, Math.round((recipe.posterAtMs * frames.length) / ms)),
        );
  const hasMotion =
    !interactionError && visibleFrames >= (recipe.minFrames ?? 3);
  if (!(hasMotion || recipe.allowStill)) {
    throw new Error("No meaningful visual change");
  }
  run("cwebp", [
    "-quiet",
    "-q",
    "94",
    join(folder, `${String(poster).padStart(3, "0")}.png`),
    "-o",
    webp,
  ]);
  if (!hasMotion) {
    copyFileSync(webp, new URL(`${slug}.webp`, OUTPUT));
    process.stdout.write(`STILL ${slug}: no meaningful motion\n`);
    return;
  }
  run("ffmpeg", [
    "-v",
    "error",
    "-y",
    ...source,
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    mp4,
  ]);
  copyFileSync(webp, new URL(`${slug}.webp`, OUTPUT));
  copyFileSync(mp4, new URL(`${slug}.mp4`, OUTPUT));
  const files = new Set(readdirSync(OUTPUT));
  const clips = [...files]
    .filter(
      (file) => file.endsWith(".mp4") && files.has(`${file.slice(0, -4)}.webp`),
    )
    .map((file) => file.slice(0, -4))
    .sort((a, b) => a.localeCompare(b, "en"));
  writeFileSync(MANIFEST, `${JSON.stringify(clips, null, 2)}\n`);
  process.stdout.write(
    `PASS ${slug} ${frames.length} frames, ${visibleFrames} moving, ${readFileSync(mp4).length} bytes\n`,
  );
}

async function main() {
  let browser;
  let server;
  // Keep a process handle so a stuck GPU cannot leave Chrome running.
  const timer = setTimeout(() => {
    server?.process().kill("SIGKILL");
  }, 52_000);
  try {
    server = await chromium.launchServer({
      args: [
        "--enable-webgl",
        "--enable-unsafe-swiftshader",
        ...(slugs.some((slug) => recipes.get(slug)?.requireWebgl)
          ? ["--use-angle=swiftshader"]
          : []),
      ],
      channel: "chrome",
      timeout: 8000,
    });
    browser = await chromium.connect(server.wsEndpoint(), { timeout: 4000 });
    const wide = slugs.every(
      (slug) =>
        slug.startsWith("block-") ||
        slug.startsWith("template-") ||
        recipes.get(slug)?.kind === "reflow" ||
        recipes.get(slug)?.wide === true,
    );
    const page = await browser.newPage({
      colorScheme: "light",
      deviceScaleFactor: wide ? 1 : 2,
      viewport: wide ? WIDE_SIZE : SIZE,
    });
    await page.route("**/*", async (route) => {
      const req = route.request();
      if (
        req.method() === "GET" &&
        req.url().startsWith("https://cdn.syndication.twimg.com/tweet-result?")
      ) {
        await sleep(950);
        return route.continue();
      }
      return req.url().startsWith(`${BASE}/`) ||
        (req.method() === "GET" &&
          req
            .url()
            .startsWith("https://api.github.com/repos/educlopez/smoothui")) ||
        ["font", "image", "media"].includes(req.resourceType())
        ? route.continue()
        : route.abort();
    });
    for (const slug of slugs) {
      if (!force && existsSync(new URL(`${slug}.mp4`, OUTPUT))) {
        continue;
      }
      const configured =
        recipes.get(slug) ??
        (wide
          ? {
              allowStill: true,
              kind: "block",
              ms: 2600,
              poster: 0,
              useTrigger: INTERACTIVE_BLOCK.test(slug),
            }
          : undefined);
      const recipe = primitives.has(slug)
        ? {
            minDelta: 0.01,
            minFrames: 1,
            ...configured,
            allowStill: true,
            kind: configured?.kind ?? "auto",
          }
        : configured;
      if (!recipe) {
        process.stderr.write(`SKIP ${slug}: no reviewed recording plan\n`);
        continue;
      }
      const folder = mkdtempSync(join(tmpdir(), "smoothui-clip-"));
      try {
        await capture(page, slug, recipe, folder);
      } catch (error) {
        process.stderr.write(
          `SKIP ${slug}: ${String(error.message).split("\n")[0]}\n`,
        );
      } finally {
        rmSync(folder, { recursive: true });
      }
      if (!browser.isConnected()) {
        break;
      }
    }
  } finally {
    try {
      await browser?.close();
      await server?.close();
    } finally {
      clearTimeout(timer);
    }
  }
}

if (status) {
  // Charts are catalogue components with their own docs section.
  const catalogue = ["components", "charts"]
    .flatMap(
      (section) =>
        JSON.parse(
          readFileSync(
            new URL(
              `../apps/docs/content/docs/${section}/meta.json`,
              import.meta.url,
            ),
            "utf8",
          ),
        ).pages,
    )
    .filter((slug) => slug !== "index" && !slug.startsWith("---"));
  const pending = catalogue.filter(
    (slug) =>
      !(
        existsSync(new URL(`${slug}.mp4`, OUTPUT)) &&
        existsSync(new URL(`${slug}.webp`, OUTPUT))
      ),
  );
  const queued = pending.filter((slug) => recipes.has(slug));
  process.stdout.write(
    `${catalogue.length - pending.length}/${catalogue.length} recorded\n\nRecipes awaiting a valid clip (${queued.length}):\n${queued.join(" ")}\n\nNeeds a capture recipe (${pending.length - queued.length}):\n${pending.filter((slug) => !recipes.has(slug)).join(" ")}\n`,
  );
} else if (
  slugs.length > 10 ||
  slugs.length === 0 ||
  slugs.some((slug) => !ASSET_SLUG.test(slug))
) {
  process.stderr.write("Pass one to ten explicit catalogue slugs.\n");
  process.exitCode = 1;
} else {
  await main();
}
