# Chromium test selection

The `Plan Chromium tests` job compares the tested PR merge commit against its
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
- Chromium smoke uses two workers only when running an affected subset that
  does not include the landing playground spec. Full runs, the landing spec,
  and the repeat job stay serial. GitHub schedules the nightly full run from
  the default branch.
- Add `ci:full` before the next PR update to force full, serial Chromium.
  Adding the label alone does not start a new run.

Update `scripts/browser-test-impact.mjs` when adding a dependency to a mapped
spec or mapping another area. Include every consumer of a mapped input, not
just the spec named after it. Leave cross-cutting paths unmapped. Verify with
`node --test scripts/select-browser-tests.test.mjs`.

The optional repository Actions variable `BROWSER_TEST_SELECTION` can set
`observe` to report partial selections without applying them, or `full` to
disable both selection and the two-worker trial. Unset the variable to restore
the default affected mode. Compare full Chromium job wall times, retries, and
failures with the one-worker baseline before expanding parallelism.
