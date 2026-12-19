export const repeatSpecs = [
  "tests/browser/docs-mobile.spec.ts",
  "tests/browser/interactive-components.spec.ts",
];

export const unrelatedPaths = [
  "README.md",
  "packages/cli/scripts/commands/",
  "packages/cli/scripts/prompts/",
  "packages/cli/scripts/utils/",
];

const component = (slug, specs, extraPaths = []) => ({
  paths: [
    `packages/smoothui/components/${slug}/`,
    `apps/docs/examples/${slug}.tsx`,
    ...extraPaths,
  ],
  specs: specs.map((spec) => `tests/browser/${spec}.spec.ts`),
});

export const impactRules = [
  component("backplate-composer", ["backplate-composer"]),
  component("detent-dial", ["bencho-next-ten", "detent-dial-orbit"]),
  component("dialog", ["interactive-components"]),
  component("dock", ["docs-mobile"], ["apps/docs/examples/canvas/dock.tsx"]),
  component(
    "dropdown-menu",
    ["interactive-components"],
    ["apps/docs/examples/genie-popover.tsx"]
  ),
  component("word-relay", ["word-relay"]),
];
