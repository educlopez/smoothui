// Fails when a Biome suppression comment no longer silences a diagnostic.
// Biome still honours those comments (`pnpm lint` runs `biome lint`), but an
// unused suppression is only a warning, so `biome lint` exits 0 and the dead
// comment can land. Issue #362 and #367 cleaned three such leftovers; this
// check keeps them from growing back.
//
// Runs with the repo's Biome binary:
//   node scripts/unused-biome-suppressions.ts

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

export const UNUSED_CATEGORY = "suppressions/unused";
const SUPPRESSION_TOKEN = ["biome", "ignore"].join("-");

export interface BiomeDiagnostic {
  category?: string;
  location?: {
    path?: string;
    start?: { column?: number; line?: number };
  };
  message?: string;
}

export interface UnusedSuppression {
  column: number;
  file: string;
  line: number;
  message: string;
}

export const findUnusedSuppressions = (
  diagnostics: readonly BiomeDiagnostic[],
): UnusedSuppression[] => {
  const findings: UnusedSuppression[] = [];
  for (const diagnostic of diagnostics) {
    if (diagnostic.category !== UNUSED_CATEGORY) {
      continue;
    }
    findings.push({
      column: diagnostic.location?.start?.column ?? 1,
      file: diagnostic.location?.path ?? "<unknown>",
      line: diagnostic.location?.start?.line ?? 1,
      message:
        diagnostic.message ??
        "Suppression comment has no effect. Remove the suppression or make sure you are suppressing the correct rule.",
    });
  }
  return findings;
};

export const parseBiomeDiagnostics = (stdout: string): BiomeDiagnostic[] => {
  const parsed: unknown = JSON.parse(stdout);
  if (
    parsed === null ||
    typeof parsed !== "object" ||
    !("diagnostics" in parsed) ||
    !Array.isArray(parsed.diagnostics)
  ) {
    throw new Error("Biome JSON reporter did not return a diagnostics array.");
  }
  return parsed.diagnostics as BiomeDiagnostic[];
};

const biomeBinary = (root: string) => {
  const local = path.join(root, "node_modules/.bin/biome");
  if (existsSync(local)) {
    return local;
  }
  throw new Error(
    "Biome is not installed. Run pnpm install before checking unused suppressions.",
  );
};

export const lintDiagnostics = (
  root: string,
  targets: readonly string[] = ["."],
): BiomeDiagnostic[] => {
  let stdout = "";
  try {
    stdout = execFileSync(
      biomeBinary(root),
      [
        "lint",
        `--config-path=${root}`,
        "--reporter=json",
        "--max-diagnostics=none",
        ...targets,
      ],
      {
        cwd: root,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } catch (error) {
    const { stderr, stdout: captured } = error as {
      stderr?: string;
      stdout?: string;
    };
    if (typeof captured === "string" && captured.length > 0) {
      stdout = captured;
    } else {
      const detail =
        typeof stderr === "string" && stderr.length > 0
          ? stderr
          : String(error);
      throw new Error(
        `Biome lint failed while checking suppressions.\n${detail}`,
        {
          cause: error,
        },
      );
    }
  }
  return parseBiomeDiagnostics(stdout);
};

const formatFinding = (finding: UnusedSuppression) =>
  `${finding.file}:${finding.line}:${finding.column} unused ${SUPPRESSION_TOKEN}. ${finding.message}`;

const main = () => {
  const root = path.resolve(import.meta.dirname, "..");
  const findings = findUnusedSuppressions(lintDiagnostics(root));
  if (findings.length === 0) {
    process.stdout.write(`No unused ${SUPPRESSION_TOKEN} suppressions.\n`);
    return;
  }
  for (const finding of findings) {
    process.stdout.write(`${formatFinding(finding)}\n`);
  }
  process.stdout.write(
    `\n${findings.length} unused ${SUPPRESSION_TOKEN} suppression(s). Remove the comment; Biome reports these as warnings and \`biome lint\` still exits 0.\n`,
  );
  process.exitCode = 1;
};

if (import.meta.main) {
  main();
}
