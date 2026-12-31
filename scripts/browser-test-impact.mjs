export const repeatSpecs = [
  "tests/browser/docs-mobile.spec.ts",
  "tests/browser/interactive-components.spec.ts",
];

export const internalDocs = [
  /^docs\/contributing\/[^/]+\.md$/,
  /^docs\/contributing\/media-provenance\/[^/]+\.(?:json|md|txt)$/,
];

// Release PRs are generated: they only touch these and a manifest version.
export const releaseNotes = [
  ".release-please-manifest.json",
  "packages/cli/CHANGELOG.md",
  "packages/smoothui/CHANGELOG.md",
];

export const unrelatedPaths = [
  ...releaseNotes,
  "AGENTS.md",
  "CONTRIBUTING.md",
  "README.md",
  "packages/cli/scripts/commands/",
  "packages/cli/scripts/prompts/",
  "packages/cli/scripts/utils/",
];

const component = (slug, specs, extraPaths = []) => ({
  paths: [
    `packages/smoothui/components/${slug}/`,
    `apps/docs/examples/${slug}.tsx`,
    `apps/docs/examples/canvas/${slug}.tsx`,
    ...extraPaths,
  ],
  specs: specs.map((spec) => `tests/browser/${spec}.spec.ts`),
});

const componentGroup = (spec, slugs) =>
  slugs.map((slug) => component(slug, [spec]));

export const dashboardPaths = [
  "packages/smoothui/templates/dashboard-template/",
  "apps/docs/examples/dashboard-template.tsx",
  "apps/docs/content/docs/templates/dashboard.mdx",
  "apps/docs/components/gallery/shots/dashboard-template-desktop.webp",
  "apps/docs/components/gallery/shots/dashboard-template-mobile.webp",
  "apps/docs/public/catalogue/template-dashboard-template.mp4",
  "apps/docs/public/catalogue/template-dashboard-template.webp",
  "apps/docs/public/showcase/dashboard-template-desktop.webp",
  "apps/docs/public/showcase/dashboard-template-mobile.webp",
];

export const impactRules = [
  {
    // Changelog entries are written twice: in the guide and in the popover.
    paths: [
      "apps/docs/content/docs/guides/",
      "apps/docs/lib/changelog-data.ts",
    ],
    specs: [
      "tests/browser/design-accessibility.spec.ts",
      "tests/browser/docs-index-layout.spec.ts",
      "tests/browser/seo-growth.spec.ts",
    ],
  },
  {
    paths: ["apps/docs/content/blog/"],
    specs: [
      "tests/browser/blog-cover-artwork.spec.ts",
      "tests/browser/design-accessibility.spec.ts",
      "tests/browser/docs-index-layout.spec.ts",
      "tests/browser/generated-demo-media.spec.ts",
      "tests/browser/seo-growth.spec.ts",
    ],
  },
  {
    paths: dashboardPaths,
    specs: [
      "tests/browser/dashboard-template.spec.ts",
      "tests/browser/docs-index-layout.spec.ts",
    ],
  },
  ...componentGroup("bencho-next-ten", [
    "cite-deck",
    "flow-hint",
    "phase-ledger",
    "soft-dock",
    "spectral-pass",
    "transfer-dial",
    "undo-row",
  ]),
  ...componentGroup("bencho-seventh", [
    "assembly-loader",
    "bow-slider",
    "folder-cascade",
    "hinged-photo",
    "notched-option",
    "ripple-mesh",
    "route-matrix",
  ]),
  ...componentGroup("bencho-sixth", [
    "certificate-stack",
    "field-trace",
    "invoice-pleat",
    "measure-lens",
    "photo-reflow",
  ]),
  ...componentGroup("bencho-week-and-seats", ["seat-sightline", "week-rail"]),
  ...componentGroup("generated-demo-media", [
    "animated-avatar-group",
    "animated-list",
  ]),
  ...componentGroup("legacy-priority", ["perspective-text-3d"]),
  ...componentGroup("sector-and-cinder", [
    "cinder-card",
    "dust-away",
    "sector-scan",
  ]),
  component("backplate-composer", [
    "backplate-composer",
    "mobile-interactions",
  ]),
  component("barcode-scan", ["barcode-scan", "landing-playground"]),
  component("detent-dial", ["bencho-next-ten", "detent-dial-orbit"]),
  component("dialog", ["interactive-components", "landing-playground"]),
  component("dock", ["docs-index-layout", "docs-mobile"]),
  component(
    "dropdown-menu",
    ["interactive-components"],
    ["apps/docs/examples/genie-popover.tsx"],
  ),
  component("field-passport", ["field-passport", "landing-playground"]),
  component("number-flow", [
    "installer-copy",
    "landing-playground",
    "number-flow-proportions",
    "sounds",
  ]),
  component("scrollable-card-stack", [
    "mobile-interactions",
    "stack-landscapes",
    "stack-pagination",
  ]),
  component("word-relay", ["word-relay"]),
  component("pocket-cards", ["bencho-next-ten", "mobile-interactions"]),
  component("ratio-frame", ["bencho-next-ten", "mobile-interactions"]),
  component("liquid-grip", ["bencho-seventh", "custom-interactions"]),
  component("pixel-cascade", [
    "bencho-sixth",
    "custom-interactions",
    "design-accessibility",
  ]),
  component("stretch-stepper", ["bencho-sixth", "custom-interactions"]),
  component("social-hover-card", [
    "custom-interactions",
    "generated-demo-media",
    "mobile-interactions",
  ]),
  component("orbital-image-wheel", ["custom-interactions", "legacy-priority"]),
  component("wallet-card", [
    "generated-demo-media",
    "legacy-priority",
    "mobile-interactions",
  ]),
];
