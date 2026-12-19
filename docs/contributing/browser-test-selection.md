# Chromium test selection

The `Plan Chromium tests` job compares the tested PR merge commit against its
first parent. Its summary shows what the selector would run and what CI
actually runs. Both existing Chromium check names stay unchanged.

- The default is observation mode: both jobs still run their full sets.
- Only a PR to `develop` can run an affected subset. PRs to `main`, manual runs,
  and the nightly run run the full sets. GitHub schedules the nightly run from
  the default branch.
- Add `ci:full` before the next PR update to force a full run. Adding the label
  alone does not trigger a new run; a manual run always runs in full.
- Unknown paths, shared inputs, and unavailable diffs run the full sets. A
  README or isolated CLI change can skip Chromium installation once selection
  is enabled.

Update `scripts/browser-test-impact.mjs` when adding a dependency to a mapped
spec or mapping another area. Include every consumer of a mapped input, not
just the spec named after it. Leave cross-cutting paths unmapped. Verify with
`node --test scripts/select-browser-tests.test.mjs`.

Before enabling selection, compare the proposed lists with the full run across
representative component, docs, CLI, and shared-input PRs. When ready, set the
repository Actions variable `BROWSER_TEST_SELECTION` to `affected`. Remove it
to switch back to observation mode. Compare the Chromium job wall times with
the observation period to measure the effect.
