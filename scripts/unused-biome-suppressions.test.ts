import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findUnusedSuppressions,
  lintDiagnostics,
  parseBiomeDiagnostics,
} from "./unused-biome-suppressions";

const ROOT = path.resolve(import.meta.dirname, "..");
const SUPPRESSION_TOKEN = ["biome", "ignore"].join("-");

// Exact leftover from flow-chart-frame.tsx before #367: a suppression for
// noNoninteractiveTabindex on a plot that no longer needed it.
const FLOW_CHART_UNUSED = `export function FlowChartFrame() {
  return (
    <div>
      {/* ${SUPPRESSION_TOKEN} lint/a11y/noNoninteractiveTabindex: the plot is a keyboard group that announces the active item. */}
      <div aria-label="Plot" />
    </div>
  );
}
`;

describe("unused Biome suppressions", () => {
  it("reads unused suppressions out of the Biome JSON reporter", () => {
    const diagnostics = parseBiomeDiagnostics(
      JSON.stringify({
        diagnostics: [
          {
            category: "lint/performance/noImgElement",
            location: {
              path: "apps/docs/app/blog/[slug]/page.tsx",
              start: { column: 19, line: 99 },
            },
            message: "Don't use <img> element.",
          },
          {
            category: "suppressions/unused",
            location: {
              path: "packages/smoothui/components/flow-chart/flow-chart-frame.tsx",
              start: { column: 11, line: 117 },
            },
            message:
              "Suppression comment has no effect. Remove the suppression or make sure you are suppressing the correct rule.",
          },
        ],
      }),
    );

    expect(findUnusedSuppressions(diagnostics)).toEqual([
      {
        column: 11,
        file: "packages/smoothui/components/flow-chart/flow-chart-frame.tsx",
        line: 117,
        message:
          "Suppression comment has no effect. Remove the suppression or make sure you are suppressing the correct rule.",
      },
    ]);
  });

  it("detects the unused flow-chart suppression that #367 removed", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "unused-biome-"));
    const fixture = path.join(directory, "flow-chart-frame.tsx");
    writeFileSync(fixture, FLOW_CHART_UNUSED);
    const findings = findUnusedSuppressions(lintDiagnostics(ROOT, [fixture]));
    expect(findings).toEqual([
      expect.objectContaining({
        file: fixture,
        line: 4,
        message:
          "Suppression comment has no effect. Remove the suppression or make sure you are suppressing the correct rule.",
      }),
    ]);
  }, 60_000);
});
