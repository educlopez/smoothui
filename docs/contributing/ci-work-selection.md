# Build and unit-test selection

The `Plan CI` summary records what each lane will do. Like the Pharo Platform
selector, it classifies the tested merge diff, treats unknown inputs
conservatively, and records the reason for each plan. Integration pushes
remain full: using the immediately preceding commit after a cancelled run
could otherwise drop changes that never got checked.

| Change in a PR to develop | Docs build | CLI package smoke | Workspace Vitest |
| --- | --- | --- | --- |
| Allowlisted internal docs | Skipped | Skipped | Skipped |
| Isolated CLI internals | Skipped | Runs | Skipped |
| Mapped component source | Runs | Skipped | Full; reports proposed affected files |
| Shared config, lockfile, or unknown input | Full | Runs | Full |

The existing `Build` check verifies each build job's result against the plan
and rejects a skipped lane unless it was explicitly excluded. The risk suite,
catalogue checks, and registry install checks stay active in `Test`. CLI unit
tests and provenance-fixture checks are part of the risk suite.
Release PRs, pushes, manual and nightly runs, and `ci:full` on a PR retain
the full build and unit coverage.

## Pilots

- **Sampled docs build:** set the Actions variable `PR_DOCS_BUILD=sample`.
  Only eligible PRs to `develop` use the sample. Next still builds and checks
  types; large dynamic route groups prerender sentinels and matching changed
  slugs instead of enumerating all paths into output. Registry styles are each
  sampled. Vercel deployments and ordinary builds do not see this mode.
- **Affected workspace units:** inspect the proposed list from eligible PRs
  before setting `PR_UNIT_TESTS=affected`. The selection uses Vitest's graph
  of static dependencies, colocated component tests, and package-wide guards.
  An unreadable or empty match falls back to full. Affected runs do not apply
  global coverage thresholds to a subset; full runs keep those thresholds.
  Dynamic dependencies or new shared fixtures must not be added to the
  affected allowlist without checking what reads them.

Both pilots are off by default. Remove the corresponding variable to roll
back a pilot. Compare the docs job's wall time and prerender count, or the
Vitest file count and elapsed time, against a full CI run before enabling it.
