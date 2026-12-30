# Chromium test selection

The `Plan CI` job compares the tested PR merge commit against its
first parent. Its summary shows what the selector would run and what CI
actually runs. Both existing Chromium check names stay unchanged.

- PRs to `develop` and `main` use the no-impact fast path: repository prose, Markdown
  directly under `docs/contributing/`, flat media provenance records (`.md`,
  `.json`, `.txt`), and the listed CLI internals can skip both browser jobs.
  Other checks still run, including tests that read media provenance fixtures.
- A change confined to a mapped component and its demos runs only the related
  specs by default. Several components share a spec file, so a change can
  still run neighboring cases in that file. Guides and blog posts run the
  specs that render them. Other docs under `apps/docs/content/`, unknown paths, shared inputs, and unavailable diffs
  keep full coverage unless a path is explicitly mapped.
- Full Chromium on PRs to `develop` or `main` is split across four runners
  with one worker each. All of them must pass the existing Chromium gate.
  Affected subsets can use two workers on one runner, except the landing
  spec. The repeat job and full runs outside pull requests stay serial.
- Each smoke shard uploads aggregate test durations per file, including
  retries. In split runs, whole specs are assigned longest-first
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
disable selection and parallelism. Try the split suite on any branch with
`gh workflow run test.yml --ref <branch> -f balanced_chromium=true`.
The nightly full run happens from the default branch and stays serial.

## Docs build

`scripts/plan-ci-work.mjs` picks the docs build for the same PR diff. PRs to
`develop` and `main` prerender a sample of the static routes, plus the pages
they change. Global CSS, app config, the registry and shared packages still
prerender every page, and so do pushes to both branches. `ci:full` forces it.

A generated release PR, where a manifest only changes its `version`, skips the
docs build and Chromium. A CLI release still packs and smoke-tests the CLI.
