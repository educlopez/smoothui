import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  dashboardPaths,
  impactRules,
  internalDocs,
  unrelatedPaths,
} from "./browser-test-impact.mjs";
import { changedFiles } from "./select-browser-tests.mjs";

const cliPrefixes = unrelatedPaths.filter((path) =>
  path.startsWith("packages/cli/"),
);
const prose = unrelatedPaths.filter(
  (path) => !path.startsWith("packages/cli/"),
);
const webPrefixes = [
  "apps/docs/",
  "packages/data/",
  "packages/smoothui/",
  "packages/smoothui-utils/",
  "packages/shadcn-ui/",
];
const componentInput =
  /^packages\/smoothui\/components\/([a-z0-9-]+)\/(?:[^/]+\/)*[^/]+\.(?:tsx?|css)$/;
const sampleInput =
  /^(?:apps\/docs\/content\/(?:docs|blog)\/(?:[a-z0-9-]+\/)*|apps\/docs\/examples\/(?:canvas\/)?)([a-z0-9-]+)\.(?:mdx|tsx)$/;
const mappedComponents = new Set(impactRules.map(({ paths }) => paths[0]));

const isProse = (file) =>
  prose.includes(file) || internalDocs.some((rule) => rule.test(file));
const isCli = (file) => cliPrefixes.some((prefix) => file.startsWith(prefix));
const isWeb = (file) => webPrefixes.some((prefix) => file.startsWith(prefix));
const isDashboard = (file) =>
  dashboardPaths.some((path) =>
    path.endsWith("/") ? file.startsWith(path) : file === path,
  );
const mappedComponent = (file) => {
  const slug = componentInput.exec(file)?.[1];
  return slug && mappedComponents.has(`packages/smoothui/components/${slug}/`)
    ? slug
    : null;
};
const previewSlugs = (file) => {
  if (isDashboard(file)) {
    return ["dashboard", "dashboard-template"];
  }
  return [mappedComponent(file) || sampleInput.exec(file)?.[1]];
};

const fullPlan = (reason) => ({
  cli: "run",
  docs: "full",
  reason,
  slugs: [],
  unit: "full",
});

export const planCiWork = ({
  baseRef,
  event,
  forceFull,
  readDiff = changedFiles,
  sampleBuild = true,
  affectedUnits = false,
}) => {
  if (event !== "pull_request" || baseRef !== "develop" || forceFull) {
    return fullPlan("Full verification outside ordinary develop PRs");
  }

  let files;
  try {
    files = readDiff().filter((file) => !isProse(file));
  } catch {
    return fullPlan("Could not read the PR merge diff");
  }
  if (files.some((file) => !(isCli(file) || isWeb(file)))) {
    return fullPlan("Shared or unclassified input");
  }
  if (files.some((file) => file.endsWith("/package.json"))) {
    return fullPlan("Package manifest changed");
  }

  const webFiles = files.filter(isWeb);
  const slugs = webFiles.flatMap(previewSlugs);
  const unitCandidate =
    webFiles.length > 0 &&
    !files.some(isCli) &&
    webFiles.every((file) => mappedComponent(file) || isDashboard(file));
  const docsMode = sampleBuild && slugs.every(Boolean) ? "sample" : "full";
  const unitMode = affectedUnits ? "affected" : "observe";
  const workspaceMode = unitCandidate ? unitMode : "full";
  return {
    cli: files.some(isCli) ? "run" : "skip",
    docs: webFiles.length === 0 ? "skip" : docsMode,
    reason:
      files.length === 0
        ? "Internal documentation only or no changes"
        : "Classified PR inputs",
    slugs: [...new Set(slugs.filter(Boolean))].sort(),
    unit: webFiles.length === 0 ? "skip" : workspaceMode,
  };
};

const main = () => {
  const plan = planCiWork({
    affectedUnits: process.env.PR_UNIT_TESTS === "affected",
    baseRef: process.env.GITHUB_BASE_REF,
    event: process.env.GITHUB_EVENT_NAME,
    forceFull: process.env.CI_FULL === "true",
    sampleBuild: (process.env.PR_DOCS_BUILD || "sample") === "sample",
  });
  const receipt = [
    "### Build and unit-test plan",
    `- Decision: ${plan.reason}`,
    `- Docs build: ${plan.docs}`,
    `- CLI package smoke: ${plan.cli}`,
    `- Bun workspace: ${plan.unit} (risk suite always runs)`,
    `- Candidate slugs: ${plan.slugs.join(", ") || "none"}`,
    "",
  ];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, receipt.join("\n"));
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    [
      `docs=${plan.docs}`,
      `cli=${plan.cli}`,
      `unit=${plan.unit}`,
      `slugs=${plan.slugs.join(",")}`,
      "",
    ].join("\n"),
  );
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
