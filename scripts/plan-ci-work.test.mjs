import assert from "node:assert/strict";
import { test } from "node:test";
import {
  sampleStaticParams,
  usesSeparateCiTypecheck,
} from "../apps/docs/lib/ci-static-params.ts";
import { planCiWork } from "./plan-ci-work.mjs";

const plan = (files, options = {}) =>
  planCiWork({
    baseRef: "develop",
    event: "pull_request",
    readDiff: () => files,
    // The default reads the checkout's own diff, which fails on release PRs.
    versionBump: () => false,
    ...options,
  });

test("internal prose skips build lanes and the unaffected workspace suite", () => {
  const result = plan([
    "README.md",
    "docs/contributing/media-provenance/troupe-import.json",
  ]);
  assert.equal(result.docs, "skip");
  assert.equal(result.cli, "skip");
  assert.equal(result.unit, "skip");
});

test("CLI internals only build and pack CLI", () => {
  const result = plan(["packages/cli/scripts/commands/add.ts"]);
  assert.equal(result.docs, "skip");
  assert.equal(result.cli, "run");
  assert.equal(result.unit, "skip");
});

test("mapped components sample docs by default but only propose affected units", () => {
  const file = "packages/smoothui/components/dropdown-menu/index.tsx";
  const result = plan([file]);
  assert.equal(result.docs, "sample");
  assert.equal(plan([file], { sampleBuild: false }).docs, "full");
  assert.equal(result.cli, "skip");
  assert.equal(result.unit, "observe");
  const optIn = plan([file], { affectedUnits: true, sampleBuild: true });
  assert.equal(optIn.docs, "sample");
  assert.equal(optIn.unit, "affected");
  assert.deepEqual(optIn.slugs, ["dropdown-menu"]);
});

test("changed public content is kept in sampled builds, but does not narrow tests", () => {
  const result = plan(["apps/docs/content/docs/guides/getting-started.mdx"], {
    sampleBuild: true,
  });
  assert.equal(result.docs, "sample");
  assert.equal(result.unit, "full");
  assert.deepEqual(result.slugs, ["getting-started"]);
});

test("dashboard artwork and implementation keep both docs route aliases", () => {
  const result = plan([
    "packages/smoothui/templates/dashboard-template/dashboard-data.ts",
    "apps/docs/components/gallery/shots/dashboard-template-mobile.webp",
    "apps/docs/public/catalogue/template-dashboard-template.mp4",
  ]);
  assert.equal(result.docs, "sample");
  assert.deepEqual(result.slugs, ["dashboard", "dashboard-template"]);
  assert.equal(result.unit, "observe");
});

test("a new docs page samples the build without narrowing unit tests", () => {
  const result = plan([
    "apps/docs/app/author/eduardo-calvo-lopez/page.tsx",
    "apps/docs/app/sitemap.ts",
    "apps/docs/components/landing/footer.tsx",
    "apps/docs/content/docs/guides/changelog.mdx",
    "apps/docs/lib/author.ts",
    "apps/docs/public/author/eduardo-calvo-lopez.webp",
  ]);
  assert.equal(result.docs, "sample");
  assert.equal(result.unit, "full");
  assert.deepEqual(result.slugs, ["changelog"]);
});

test("a browser spec does not widen the build it ships with", () => {
  const spec = "tests/browser/seo-growth.spec.ts";
  assert.equal(plan([spec, "apps/docs/app/blog/page.tsx"]).docs, "sample");
  assert.equal(plan([spec]).docs, "skip");
  assert.equal(plan(["tests/browser/helpers.ts"]).docs, "full");
});

test("new components and blocks are prerendered in the sample", () => {
  const result = plan([
    "packages/smoothui/components/index.ts",
    "packages/smoothui/components/not-yet-mapped/index.tsx",
    "packages/smoothui/blocks/faqs/faq-4/index.tsx",
    "packages/smoothui/blocks/faqs/index.ts",
    "packages/smoothui/templates/chat-template/index.tsx",
  ]);
  assert.equal(result.docs, "sample");
  assert.equal(result.unit, "full");
  assert.deepEqual(result.slugs, [
    "chat",
    "chat-template",
    "faq-4",
    "faqs",
    "not-yet-mapped",
  ]);
});

test("a category index page is sampled by its directory name", () => {
  const result = plan(["apps/docs/content/docs/guides/index.mdx"]);
  assert.equal(result.docs, "sample");
  assert.deepEqual(result.slugs, ["guides"]);
});

test("registry, config and shared library inputs build every docs page", () => {
  for (const file of [
    "apps/docs/app/layout.tsx",
    "apps/docs/app/r/[name]/route.ts",
    "apps/docs/app/smoothui.css",
    "apps/docs/lib/ci-static-params.ts",
    "apps/docs/lib/package.ts",
    "apps/docs/lib/registry-tokens.ts",
    "apps/docs/lib/source.ts",
    "apps/docs/next.config.ts",
    "apps/docs/scripts/verify-registry.mts",
    "packages/data/index.ts",
    "packages/shadcn-ui/components/ui/button.tsx",
    "packages/smoothui/blocks/index.ts",
    "packages/smoothui/blocks/shared/logo-marquee.tsx",
    "packages/smoothui/lib/animation.ts",
  ]) {
    const result = plan([file, "apps/docs/app/blog/page.tsx"]);
    assert.equal(result.docs, "full", file);
  }
});

test("cross-cutting inputs keep full coverage", () => {
  for (const file of [
    "apps/docs/app/global.css",
    "pnpm-lock.yaml",
    ".github/workflows/test.yml",
    "packages/cli/package.json",
  ]) {
    const result = plan([file], { affectedUnits: true, sampleBuild: true });
    assert.equal(result.docs, "full", file);
    assert.equal(result.unit, "full", file);
  }
  assert.equal(plan(["pnpm-lock.yaml"]).cli, "run");
});

test("PRs to main are planned from their own diff", () => {
  const options = { baseRef: "main" };
  const text = plan(["apps/docs/content/blog/new-post.mdx"], options);
  assert.equal(text.docs, "sample");
  assert.equal(text.cli, "skip");
  assert.deepEqual(text.slugs, ["new-post"]);
  assert.equal(plan(["pnpm-lock.yaml"], options).docs, "full");
});

test("generated release PRs only verify what they publish", () => {
  const release = (name) =>
    plan(
      [
        ".release-please-manifest.json",
        `packages/${name}/CHANGELOG.md`,
        `packages/${name}/package.json`,
      ],
      {
        baseRef: "main",
        versionBump: (file) => file.endsWith("/package.json"),
      },
    );
  const library = release("smoothui");
  assert.deepEqual(
    [library.docs, library.cli, library.unit],
    ["skip", "skip", "skip"],
  );
  const cli = release("cli");
  assert.deepEqual([cli.docs, cli.cli, cli.unit], ["skip", "run", "skip"]);
});

test("nightly, manual, integration pushes and ci:full are always full", () => {
  for (const options of [
    { baseRef: "release" },
    { event: "schedule" },
    { event: "workflow_dispatch" },
    { event: "push" },
    { forceFull: true },
  ]) {
    const result = plan(["README.md"], {
      ...options,
      affectedUnits: true,
      sampleBuild: true,
    });
    assert.equal(result.docs, "full");
    assert.equal(result.cli, "run");
    assert.equal(result.unit, "full");
  }
});

test("unreadable diff cannot accidentally skip checks", () => {
  const result = plan([], { readDiff: assert.fail });
  assert.equal(result.docs, "full");
  assert.equal(result.cli, "run");
  assert.equal(result.unit, "full");
});

const sampleEnv = {
  GITHUB_ACTIONS: "true",
  GITHUB_BASE_REF: "develop",
  GITHUB_EVENT_NAME: "pull_request",
  SMOOTHUI_CI_PRERENDER: "sample",
  SMOOTHUI_CI_SLUGS: "selected-example",
};

test("sample contains baseline, sentinels and changed params for each route", () => {
  const slugs = [
    ["guides"],
    ["blog"],
    ["posts"],
    ["components", "unused"],
    ["components", "dock"],
    ["selected-example", "image.png"],
  ];
  assert.deepEqual(
    sampleStaticParams(slugs, (slug) => slug, sampleEnv),
    [...slugs.slice(0, 3), ...slugs.slice(4)],
  );
});

test("production and non-integration builds return the original complete params", () => {
  const slugs = ["a", "b", "c", "d"];
  for (const env of [
    {},
    { ...sampleEnv, VERCEL: "1" },
    { ...sampleEnv, GITHUB_BASE_REF: "release" },
    { ...sampleEnv, GITHUB_EVENT_NAME: "push" },
    { ...sampleEnv, SMOOTHUI_CI_PRERENDER: "full" },
  ]) {
    assert.equal(
      sampleStaticParams(slugs, (slug) => slug, env),
      slugs,
    );
  }
});

test("only sampled Actions PR builds can delegate type checking", () => {
  assert.equal(usesSeparateCiTypecheck(sampleEnv), false);
  const optedIn = { ...sampleEnv, SMOOTHUI_CI_SEPARATE_TYPECHECK: "1" };
  assert.equal(usesSeparateCiTypecheck(optedIn), true);
  for (const env of [
    { ...optedIn, VERCEL: "1" },
    { ...optedIn, GITHUB_ACTIONS: "false" },
    { ...optedIn, GITHUB_BASE_REF: "release" },
    { ...optedIn, GITHUB_EVENT_NAME: "workflow_dispatch" },
    { ...optedIn, SMOOTHUI_CI_PRERENDER: "full" },
  ]) {
    assert.equal(usesSeparateCiTypecheck(env), false);
  }
});
