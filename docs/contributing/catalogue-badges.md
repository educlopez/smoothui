# Catalogue release badges

The badges and their catalogue filters use one source of truth in
[`apps/docs/lib/catalogue-badges`](../../apps/docs/lib/catalogue-badges).
The website does not query GitHub, read Git history or use a timer to compute them.
Add dates come from the committed
[`component-added.json`](../../apps/docs/lib/generated/component-added.json).

## Ordinary PRs and releases

- **New is automatic.** A documented component absent from the catalogue before
  the current featured release is New while it is within 14 days of the latest
  addition to the catalogue. No PR label or manual entry is needed.
  Keep a component's existing alias when renaming it so its history follows it.
- **Dates are generated.** Run `pnpm calculate-new` when you add a component,
  chart, block, primitive or template, and commit the manifest. The galleries
  list newest first from it, and `pnpm test:risk` fails if an entry is missing.
- **Updated is opt-in.** For a visible redesign or meaningful behavior change to
  existing components, add an update entry in that same PR:

  ```bash
  pnpm catalogue:badges mark flex-reel-edge-lens flex-reel
  ```

  The first argument is a unique, permanent change ID, not a component slug.
  Additional arguments are component slugs. Commit `updates.json` in the same PR.
  No GitHub label is required: that diff is the PR's explicit mark. Never edit or
  reuse an ID once the entry has merged. For typos, small fixes, test changes and
  media-only recaptures, do not add an entry.
- **New wins over Updated** within the same cycle. A visible improvement to a
  component introduced in that cycle does not turn its New badge into Updated.
- Merging to `develop` makes changes visible in previews, not in production.
  Small releases to `main` do not touch `baseline.json`: new slugs and marked
  updates accumulate no matter how many small releases happen in a week.

Use `pnpm catalogue:badges status` to see the labels for the current checkout.

## Featured catalogue release only

In the release PR targeting `main` that promotes the featured catalogue batch:

```bash
git fetch origin main
pnpm catalogue:badges rotate
pnpm catalogue:badges status
```

Commit the generated `baseline.json` in that PR. It snapshots both the
component slugs and update IDs already on `origin/main`, **not** the slugs on
the release branch. The previous badges drop away; any new slugs or explicitly
marked updates that arrive with the featured batch become the new set. If the
featured batch has neither, the new cycle starts with no badges.

CI rejects a changed baseline in a main PR if it does not match that PR's
current base. If `main` advances, refresh the PR, fetch and regenerate.
Sync the merged `main` back into `develop` to keep previews on the same cycle.
Do not rotate for release-please version bumps, deploy retries or hotfixes.
Do not add `new:` dates to component MDX; the catalogue no longer reads them
for these badges. Historical guide and primitive labels are separate.
