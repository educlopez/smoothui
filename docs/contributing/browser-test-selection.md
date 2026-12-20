# Chromium test selection

The `Plan CI` job compares the tested PR merge commit against its
first parent. Its summary shows what the selector would run and what CI
actually runs. Both existing Chromium check names stay unchanged.

- Only PRs to `develop` use the no-impact fast path: repository prose, Markdown
  directly under `docs/contributing/`, flat media provenance records (`.md`,
  `.json`, `.txt`), and the listed CLI internals can skip both browser jobs.
  Other checks still run, including tests that read media provenance fixtures.
- A change confined to a mapped component and its demos runs only the related
  specs by default. Several components share a spec file, so a change can
  still run neighboring cases in that file. Public docs under
  `apps/docs/content/`, unknown paths, shared inputs, and unavailable diffs
  keep full coverage unless a path is explicitly mapped.
- Full Chromium defaults to one serial runner. An experiment can split full
  Chromium on ordinary PRs to `develop` across two runners with one worker
  each. They must both pass the existing Chromium gate.
  Affected subsets can use two workers on one runner, except the landing
  spec. The repeat job and full runs outside PRs to `develop` stay serial.
- Each smoke shard uploads aggregate test durations per file, including
  retries. In the two-runner trial, whole specs are assigned longest-first
  to the currently lighter runner using the checked-in timing baseline.
  New specs get the median observed duration. Each shard checks its
  exact case inventory against Playwright before running. Compare the
  slowest shard and total runner minutes, not the duration of the final gate.
- Add `ci:full` before the next PR update to force full, serial Chromium.
  Adding the label alone does not start a new run.

Update `scripts/browser-test-impact.mjs` when adding a dependency to a mapped
spec or mapping another area. Include every consumer of a mapped input, not
just the spec named after it. Leave cross-cutting paths unmapped. Verify with
`node --test scripts/select-browser-tests.test.mjs`.

The optional repository Actions variable `BROWSER_TEST_SELECTION` can set
`observe` to report partial selections without applying them, or `full` to
disable selection and parallelism. `BROWSER_FULL_SHARDS=2` opts eligible PRs
into the two-runner experiment; leave it unset until hosted validation passes.
Run a single trial without changing repository variables with
`gh workflow run test.yml --ref <branch> -f balanced_chromium=true`.
The nightly full run happens from the default branch and stays serial.

## Component fixture pilot and selector observation

Run `pnpm test:browser:fixtures` to exercise the real AI Orb Face example in
Chromium on Vite, without starting the Next docs server. The fixture and
the docs E2E tests share the same visual and keyboard assertions; only the
docs E2E test checks route chrome and hydration. Both cases are still in
the normal E2E suite: the fixture is an opt-in comparison, not a coverage
replacement or a new required job.

To measure the same two cases on one hosted runner, including each server's
startup but excluding dependency setup, use
`gh workflow run test.yml --ref <branch> -f browser_fixture_trial=true`.
This manual benchmark alternates Next and Vite three times each, with no
retries, and does not replace the required PR workflow.

To compare complete CI runs from the same commit, trigger an ordinary
dispatch and a second one with `-f browser_cohort_trial=true`. The latter
puts the four named interaction specs on one Vite runner and leaves every
other browser test in Next. Both jobs verify the split against the complete
Playwright inventory before execution. These dispatches are isolated by
concurrency group; the split does not change standard PR coverage.

`BROWSER_COMPARE_ONLY_CHANGED=1` adds a diagnostic step to affected Chromium
runs. It lists specs found by Playwright's `--only-changed=HEAD^1` and compares
them with the explicit rules. Neither its output nor its failures change the
required suite. Native discovery found no specs for the one-file Dock probe
that our rules mapped to `docs-mobile.spec.ts`: browser tests can depend on
components through a served URL without importing their source files.
