---
name: smoothui-catalogue-release
description: >-
  Integrate, split, rename or retire a SmoothUI component across packages, registry, examples, categories, badge metadata and gallery captures.
---

# Catalogue release

Use AGENTS.md for package conventions. Trace one nearby slug through the workspace and confirm the current scripts before editing.

- A new installable needs a package directory, default and Props exports in packages/smoothui/components/index.ts, example, MDX and a sorted entry under its category in apps/docs/content/docs/components/meta.json. Keep package dependencies honest. Run the workspace install and inspect the lockfile. Cross-link split effects in the docs instead of importing one into the other.
- Follow `docs/contributing/catalogue-badges.md`: New is automatic (run `pnpm calculate-new` for the add date), Updated takes an explicit `catalogue:badges mark` entry in the PR, and only featured releases rotate the baseline. Do not add `new:` dates to component docs. Verify the badge in the sidebar, catalogue card and detail page. For renames check apps/docs/lib/legacy-registry.ts and both previous URLs; for an explicit deletion do not create an alias unless requested.
- For removal, audit exports, tests, recipes, cover, catalogue MP4/WebP, metadata, lock importer and references. Rebuild the cover manifest through the poster command; do not hand-edit component-shots.ts. If a stale missing import blocks dev, run the poster command without --force for a known slug with an existing cover.
- Add a deterministic gesture to scripts/gallery-clip-recipes.mjs. Use an existing docs server when available. Run sequentially, respecting AGENTS.md browser limits:

      DOCS_URL=http://localhost:3198 POSTER_CHANNEL=chrome pnpm capture:posters --force --only <slug>
      DOCS_URL=http://localhost:3198 node scripts/capture-gallery-clips.mjs --force <slug>

  Replace the port and slug with verified values. Check the capture output, public assets and gallery-clips.json. Inspect the poster and moving frames via smoothui-visual-parity.
- Run pnpm test:risk, the affected library tests, pnpm --filter docs exec tsc --noEmit and pnpm --filter docs exec tsx scripts/verify-registry.mts. Inspect the generated item, not just the page. A successful docs import does not prove a standalone install.
