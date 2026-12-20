# Build and unit-test selection

The `Plan CI` summary records what each lane will do. Like the Pharo Platform
selector, it classifies the tested merge diff, treats unknown inputs
conservatively, and records the reason for each plan. Integration pushes
remain full: using the immediately preceding commit after a cancelled run
could otherwise drop changes that never got checked.

| Change in a PR to develop                 | Docs build | CLI package smoke | Workspace Bun                         |
| ----------------------------------------- | ---------- | ----------------- | ------------------------------------- |
| Allowlisted internal docs                 | Skipped    | Skipped           | Skipped                               |
| Isolated CLI internals                    | Skipped    | Runs              | Skipped                               |
| Mapped component source                   | Sampled    | Skipped           | Full; reports proposed affected files |
| Dashboard template and scoped artwork     | Sampled    | Skipped           | Full; reports proposed affected files |
| Shared config, lockfile, or unknown input | Full       | Runs              | Full                                  |

The existing `Build` check verifies each build job's result against the plan
and rejects a skipped lane unless it was explicitly excluded. The risk suite,
catalogue checks, and registry install checks stay active in `Test`. CLI unit
tests and provenance-fixture checks are part of the risk suite.
Release PRs, pushes, manual and nightly runs, and `ci:full` on a PR retain
the full build and unit coverage.

## Reduced CI modes

- **Sampled docs build:** eligible PRs to `develop` use it by default.
  Set `PR_DOCS_BUILD=full` to restore full prerendering for all PRs.
  The separate `Typecheck` job remains required for a sampled `Build`, so
  Next does not repeat that check inside the sampled build. Large dynamic
  route groups prerender sentinels and changed slugs instead of generating
  every path. Each registry style is sampled separately. Vercel deployments and ordinary builds do not see this mode.
- **Affected workspace units:** inspect the proposed list from eligible PRs
  before setting `PR_UNIT_TESTS=affected`. Bun's dependency scan supplements
  colocated component tests and package-wide guards. The planner falls back
  to full when the base is unavailable or when it finds only guards. Affected runs do not apply
  global coverage thresholds to a subset; full runs keep those thresholds.
  Dynamic dependencies or new shared fixtures must not be added to the
  affected allowlist without checking what reads them.

Affected workspace units stay opt-in; remove `PR_UNIT_TESTS` to restore full coverage.
Compare job wall time and prerender counts for Next, or selected file counts
and elapsed time for Bun, against an equivalent full CI run.

## Bun toolchain

Bun runs library, risk and CLI tests, pinned to the version in `.bun-version`.
The existing `vitest` module imports run against Bun's compatibility layer;
the npm packages are still present for TypeScript declarations and the
`vitest-axe` peer dependency, not as the runner. pnpm remains the package
manager and Vitest has no test command or configuration.

`pnpm typecheck` uses `bun check` for the workspace projects, after
Fumadocs and Next generate docs types. Project aliases are relative to the
owning tsconfig rather than using the removed `baseUrl` option. The CI
checks do not emit declaration files. Next keeps its native production
build check, and the registry/alternate-Radix checks still use the
consumer TypeScript compiler.

Full workspace tests use Istanbul instrumentation because Bun's native
LCOV output does not report branch or statement counts. The gate keeps
all four numeric thresholds and counts unimported source files as uncovered.
Counters from parallel files are merged before generating JSON and LCOV.
In a clean Linux arm64 container, the migrated workspace command took 34.1 s
with coverage: 2,404 tests passed and the four existing skips remained.
The risk suite passed all 477 tests. This is not a hosted x64 CI measurement.

`pnpm lint` runs `bun lint` plus Biome's existing lint-only rules (including
CSS); Biome no longer formats files. `pnpm check` / `pnpm fix` use `bun fmt`
on your changes. CI formats against the tested commit's first parent.
Unchanged files aren't reformatted in bulk. To explicitly format all files
in a migrated area, run `bun fmt <path>`.

## Local toolchain comparison

On macOS arm64 with six workers and the same file inventory, Vitest 4.1.12
ran the workspace suite in 58.0 s and Bun 1.5.0 ran it in 9.4 s, without
coverage. After mirroring the Vite alias configuration, both reported
the same outcomes for all 2,408 cases in 417 files and all 477 risk cases
(normalizing a quote-formatting difference in the JUnit titles). Both
failed on the same intentional assertion. These were runner-only measurements:
the full CI workflow also installs dependencies and collects coverage.

An earlier standalone TypeScript preview was not a useful drop-in. Bun
1.5's native checker also required updating aliases and matching the newer
DOM typings in two test doubles before the project checks passed.

Before the migration, across eight recent successful
GitHub runs, the Lint step took a median 11.5 s; it runs in parallel with the
longer browser and build lanes. On 2,173 tracked JS/TS files, median local
times across three runs were 2.57 s for Biome, 0.08 s for Oxlint 1.98.0,
and 0.06 s for Oxfmt 0.83.0. The Oxc runs used defaults: they do not
reproduce the Ultracite rules or formatting (Oxfmt flagged 1,707 files).
Those numbers show tool speed, not equivalent checks or a PR speedup.

A better immediate change was removing duplicate work: two cold sampled
dashboard builds generated 101 paths in 91.0 s with Next's inline
typecheck and 22.7 s with the parallel CI Typecheck job owning that work.
The actual workflow's Build gate rejected a failed or skipped Typecheck in
sample mode, and the standalone Typecheck rejected an intentional TS2322.
These are local measurements, not observed PR wall times.

In a Linux arm64 Docker repeat with two workers, both runners matched by
case and outcome: 2,408 workspace cases and 477 risk cases. The workspace
run was 214.1 s with Vitest and 43.0 s with Bun, without coverage. The first
Linux comparison found an intermittent ContextMenu exit assertion in both
runners. Waiting for the entry animation to settle before exercising Escape
made the assertion repeatable: 10 of 10 runs per runner, followed by the
full comparison. This does not validate GitHub's x64 runner or Bun coverage.

The sampled build also passed on Linux arm64 with 101 routes and a passing
standalone Typecheck. Chromium ran both full shards with one worker each:
97 passed and 5 failed in the first, 99 passed and 2 failed in the second.
The failures were concentrated in the landing playground (6) and the
shared comparison interaction (1). Both shards emitted file timings.
Treat this Docker run as a diagnostic, not a green rollout signal.
