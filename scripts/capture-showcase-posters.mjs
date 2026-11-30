import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const ROOT = join(import.meta.dirname, "..", "apps/docs");
const OUT = join(ROOT, "public", "showcase");
const MANIFEST = join(ROOT, "lib", "showcase-posters.json");
const BASE = process.env.DOCS_URL ?? "http://127.0.0.1:3079";
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VIEWS = {
  desktop: { height: 900, width: 1200 },
  mobile: { height: 780, width: 390 },
};
const DPR = 2;
const ENTRANCE_SETTLE_MS = 1450;

async function capture(page, id, kind, viewport) {
  await page.setViewportSize(viewport);
  const response = await page.goto(`${BASE}/blocks/preview/${id}?poster=1`, {
    timeout: 6500,
    waitUntil: "domcontentloaded",
  });
  if (!response?.ok()) {
    throw new Error(`Preview failed: ${id} (${response?.status()})`);
  }
  const stage = page.locator("#poster-root");
  await stage.waitFor({ timeout: 4500 });
  await stage.evaluate(async (node) => {
    const images = Array.from(node.querySelectorAll("img"));
    const ready = Promise.allSettled([
      document.fonts.ready,
      ...images.map((image) => {
        image.loading = "eager";
        return image.decode();
      }),
    ]);
    await Promise.race([
      ready,
      new Promise((resolve) => setTimeout(resolve, 1100)),
    ]);
  });
  await new Promise((resolve) => setTimeout(resolve, ENTRANCE_SETTLE_MS));
  const box = await stage.boundingBox();
  if (!box?.height) {
    throw new Error(`Empty preview: ${id}/${kind}`);
  }
  const height = Math.min(viewport.height, Math.ceil(box.height));
  const screenshot = await page.screenshot({
    animations: "disabled",
    clip: { height, width: viewport.width, x: 0, y: 0 },
    timeout: 4500,
  });
  const name = `${id}-${kind}.webp`;
  const target = join(OUT, name);
  const input = `${target}.png`;
  const temp = `${target}.tmp`;
  try {
    writeFileSync(input, screenshot);
    execFileSync(
      "cwebp",
      ["-quiet", "-q", "92", "-sharp_yuv", input, "-o", temp],
      { timeout: 4500 }
    );
    renameSync(temp, target);
  } finally {
    rmSync(input, { force: true });
    rmSync(temp, { force: true });
  }
  return { height: height * DPR, width: viewport.width * DPR };
}

const ids = process.argv.slice(2);
if (!ids.length || ids.length > 5 || ids.some((id) => !SLUG.test(id))) {
  throw new Error("Pass one to five block or template preview IDs.");
}
mkdirSync(OUT, { recursive: true });
const posters = existsSync(MANIFEST)
  ? JSON.parse(readFileSync(MANIFEST, "utf8"))
  : {};
const server = await chromium.launchServer({
  channel: "chrome",
  timeout: 7000,
});
const timer = setTimeout(() => server.process().kill("SIGKILL"), 58_000);
try {
  const browser = await chromium.connect(server.wsEndpoint(), {
    timeout: 5000,
  });
  const page = await browser.newPage({ deviceScaleFactor: DPR });
  for (const id of ids) {
    const sizes = {};
    for (const [kind, viewport] of Object.entries(VIEWS)) {
      // biome-ignore lint/performance/noAwaitInLoops: capture in one reused page and viewport
      sizes[kind] = await capture(page, id, kind, viewport);
    }
    posters[id] = sizes;
    writeFileSync(
      MANIFEST,
      `${JSON.stringify(
        Object.fromEntries(
          Object.entries(posters).sort(([a], [b]) => a.localeCompare(b))
        ),
        null,
        2
      )}\n`
    );
    process.stdout.write(`Captured ${id}\n`);
  }
} finally {
  try {
    await server.close();
  } finally {
    clearTimeout(timer);
  }
}
