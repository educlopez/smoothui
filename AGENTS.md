# AGENTS.md

The single guide for agents and contributors working in this repository. `CLAUDE.md` imports this file; edit this one.

## Project

SmoothUI is a library of animated React components, blocks and templates, built with React 19, Tailwind CSS 4 and Motion 12, and installed through a shadcn-compatible registry.

```
smoothui/
├── apps/docs/              Next.js 16 docs site (Fumadocs), registry routes, examples
├── packages/smoothui/
│   ├── components/         One folder per component (kebab-case)
│   ├── blocks/             Page sections; shared helpers in blocks/shared
│   ├── templates/          Full surfaces (chat-template)
│   └── lib/animation.ts    Shared springs, easings and durations
├── packages/smoothui-utils/  `cn()` and other utilities
├── packages/shadcn-ui/     shadcn/ui components
├── packages/data/          Shared data (`@smoothui/data`)
└── packages/cli/           smoothui CLI
```

Stack: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4, Motion 12 (`motion/react`), Fumadocs, Turborepo 2, pnpm 11, TypeScript 5, Bun and Biome.

## Commands

```bash
pnpm install
pnpm dev                    # all dev servers (docs on :3000)
pnpm build                  # production builds; CI runs tests separately
pnpm check / pnpm fix       # Bun lint and format checks / format changed files. `pnpm lint` also fails on unused `biome-ignore` comments.
pnpm test                   # risk suite + turbo test
pnpm test:risk              # registry, tokens and docs tests (fast)
pnpm capture:posters --force --only <slug>
```

`pnpm` comes from corepack (`packageManager` in package.json). If it is not on PATH, the husky pre-commit hook fails: run `npm install -g corepack@latest && corepack enable`. Install corepack from npm even when Node bundles it: Node 25 and later ship without it (`corepack: command not found`). If npm fails with `EEXIST`, a global pnpm or Yarn owns that binary: check `npm ls -g --depth=0` and `npm uninstall -g pnpm` (or `yarn`) before retrying. Node is 24.15 or later (`.nvmrc`); Node 25 is not supported.

Next 16 has breaking changes from older versions. Read `apps/docs/node_modules/next/dist/docs/` before writing Next-specific code. The `nextjs-agent-rules` block in `apps/docs/AGENTS.md` is rewritten by `next dev` (`agentRules` option); commit its changes, never revert them.

## Design system

Tokens live in `apps/docs/app/smoothui.css` and ship to installers through the registry (`apps/docs/lib/registry-tokens.ts` and `registry-themes.ts`). A test (`apps/docs/lib/__tests__/registry-themes.test.ts`) keeps the two in sync; change both or it fails.

### Colour

Never hardcode a colour (hex, `rgb()`, `zinc-*`, `emerald-*`…) in a component or block. Use a token. If no token fits, add one to both files above instead of inlining a value.

| Need | Use | Notes |
|---|---|---|
| Page canvas | `bg-background` | slightly cool neutral |
| Raised surface (card, panel) | `bg-card` | white in light, 0.19 in dark |
| Floating surface (popover, menu, select, combobox, command, preview card, toast, tooltip) | `overlay-surface bg-popover text-popover-foreground` | Inverted grey panel in both modes. The utility re-scopes the roles inside it (muted, accent, border, input, inks) and owns the shadow, so do not add `shadow-*` |
| Soft neutral wash, selected row, chip | `bg-primary` + `text-primary-foreground` | **Not shadcn's ink.** `primary` is SmoothUI's light grey surface |
| Quieter surface / hover wash | `bg-muted`, `bg-secondary` | |
| Body text / secondary text | `text-foreground` / `text-muted-foreground` | |
| Brand accent | `bg-brand` + `text-on-brand` | White labels and icons on pink are about 2.7:1, a brand decision below AA. Keep the label short and at medium weight. |
| Pink text | `text-brand-ink` | Only for a short accent that carries meaning. The current page, links and hovers use `text-foreground`; the wordmark uses `text-brand`. |
| Destructive | `bg-destructive` + `text-destructive-fg` | foreground flips to dark ink in dark mode |
| Status | `bg-success`, `bg-warning`, `bg-info` + matching `-foreground` | for badges, alerts, toasts, status dots |
| Neutral ramp | `smooth-50` … `smooth-1000` | 50 is lightest in light mode and darkest in dark mode |
| Divider | `border-border` | decorative, subtle |
| Form control edge | `border-input` | distinct from the decorative divider |

Text on any fill needs 4.5:1. The rule of thumb in oklch: white text needs the fill at L ≤ 0.56; above that, use dark ink.

### Shape and state

- Match the outer border box of a single-line input, selector or action to SmoothButton: `h-(--sui-control)` (40px by default), `size-(--sui-control)` for icons. Use the `-xs`, `-sm`, `-lg` tokens for 28, 36 and 44px. Nested inputs fill the group, not a second fixed height. Avoid local height overrides in examples.
- Badges use `--sui-badge-sm` (16px) or `--sui-badge` (20px). Use `size="control"` on Badge when it shares the full height of an action row. Menus and panels use `rounded-(--sui-panel-radius)` (12px at the default radius).
- In a composite control, match each visible part to its primitive. A tag field uses the Input border, surface, radius and shadow, with a minimum height of one control. Use Badge or badgeStyles for the tags inside, not full-size buttons. Let the field grow only when another row is needed. Measure empty, populated and wrapped states separately.

- Radius follows `--radius`: `rounded-sm` … `rounded-3xl` all track the Theme Studio slider. Avoid arbitrary `rounded-[…]`.
- Focus: add the `focus-ring` utility (a thin neutral ring, 1px on text fields) to every interactive element, with `outline-none`. Never a pink ring. Never set `outline-0` / `outline-none` without a replacement. Inside an `overflow-hidden` parent, use an inset ring (`focus-visible:ring-inset`).
- Transitions on controls: the `state-transition` utility, not `transition-all`.
- Hidden-but-mounted interactive UI (opacity 0, off-screen) gets `inert`.

### Forms

- Text inputs are `text-base md:text-sm`. Below 16px, iOS zooms the page on focus.
- Form controls forward `ref` and native attributes (`aria-describedby`, `aria-invalid`, `onBlur`, `data-*`) to the interactive element, so react-hook-form and field errors work. Type them as own props plus `Omit<ComponentPropsWithRef<"button" | "input">, …>`.
- Controlled and uncontrolled: always update internal state, then call the listener. Never `if (onChange) onChange() else setInternal()`: a consumer who only listens gets a frozen component.
- Email fields: `type="email"`, `autoComplete="email"`, `name`, `required`. Async submits show a pending state and announce the result with `role="status"`.

### Icons and copy

- No emoji or pictographic characters anywhere (UI strings, code, comments, commits). Use `lucide-react` icons. Icons that carry meaning get an accessible name; decorative ones get `aria-hidden="true"`.
- Icon-only buttons need `aria-label`. Hit areas are at least 40px on touch (use a pseudo-element if the visual is smaller).
- Spell the brand **SmoothUI**.

## Animation

Rules for every animated component. `packages/smoothui/lib/animation.ts` holds the shared values; use them instead of local numbers.

For reference recreations, choose the library or renderer that reproduces the
interaction and material faithfully. Motion is the default for ordinary UI,
not a requirement for effects. Use Three.js, React Three Fiber, Rapier, WebGL,
WebGPU, GSAP, or another tool when it better matches the reference. If an
interaction depends on forces, constraints, or inertia, verify the loaded
and released states with the chosen simulation rather than substituting a
visual spring. Preserve approved gestures and provide an appropriate fallback.

1. Import `useReducedMotion` from `motion/react` and, when it is true, drop movement and make transitions instant (`DURATION_INSTANT`).
2. Animate `transform` and `opacity` only. Not `width`, `height`, `top`, `left` or `margin`; use `scale` with a `transform-origin` instead.
3. Durations: 0.2–0.3s for UI, 0.4s max for complex motion, 1s max for decorative loops.
4. Easing: `EASE_OUT` for entering, `EASE_IN_OUT` for moving, `EASE_LINEAR` for continuous loops. Never string easings (`"easeInOut"`, `"linear"`).
5. Springs: `SPRING_DEFAULT` / `SPRING_SNAPPY`, or `{ type: "spring", duration, bounce }` with an explicit `duration`. Bounce ≤ 0.1 for UI and form controls; 0.2–0.3 only for playful drag.
6. Do not enter from `scale: 0`; start at 0.95 or above.
7. Gate hover-only motion on `(hover: hover) and (pointer: fine)`. Tailwind `hover:` already does this.
8. Do not fade in section headings or primary content on scroll; it delays the content people came for.

See `ANIMATION_IMPROVEMENTS.md` for worked examples.

## Components

Each component in `packages/smoothui/components/<name>/`:

- `index.tsx` with `"use client"` when it uses hooks; default export in PascalCase.
- Exported `<Name>Props` type (documented by `AutoTypeTable`).
- `package.json` (internal deps as `workspace:*`) and `tsconfig.json` extending `@repo/typescript-config/nextjs.json`.
- Class names merged with `cn()` from `@repo/smoothui-utils`, never template literals, so consumer overrides win.
- `className` passthrough on the root; spread remaining props on the root for primitives and form controls.
- React 19: `ref` is a prop. No `forwardRef`.
- Interactive elements are `<button>`/`<a>`, never a clickable `<div>`.

### Adding a component (all steps required)

1. Create `packages/smoothui/components/<name>/` (`index.tsx`, `package.json`, `tsconfig.json`).
2. Export it from `packages/smoothui/components/index.ts`.
3. Add the example `apps/docs/examples/<name>.tsx` (default export `<Name>Demo`).
4. Add the doc `apps/docs/content/docs/components/<name>.mdx` (frontmatter: `title`, `description`, `icon`, `dependencies`, `installer`; `AutoTypeTable` for props; Usage and Accessibility sections).
5. Register it in `apps/docs/content/docs/components/meta.json`, alphabetically.
6. Run `pnpm calculate-new` and commit `component-added.json`: the galleries sort by it.
7. Capture the poster (see below) and check it in the dev server.

## Registry

- Routes: `apps/docs/app/r/`. Packaging: `apps/docs/lib/package.ts`.
- Installs run `npx shadcn@latest add @smoothui/<name>`; items auto-bundle their deps and the `tokens` item when they use SmoothUI tokens.
- `pnpm --filter docs exec tsx scripts/verify-registry.mts` checks leaks, schema, sibling imports and token coverage.
- Assets referenced by blocks must ship with the item. A `/brand/...` path only exists on smoothui.dev.

## Code style (Bun / Biome)

Install the Bun version from `.bun-version`. Run `pnpm fix` before committing; the formatter only touches changed files by default. Biome retains its additional lint rules. Beyond what the tooling catches:

- TypeScript without `any`; prefer `unknown` and narrowing over assertions. `export type` for types.
- Arrow functions, `const`, `for…of`, optional chaining, template literals, destructuring.
- Top-level regex literals; no `console.log`, `debugger` or `alert`.
- Hooks at the top level with complete dependency arrays; stable keys, not array indices.
- Semantic HTML first; ARIA only where HTML has no equivalent. No positive `tabIndex`.
- `rel="noopener"` with `target="_blank"`. No `dangerouslySetInnerHTML` unless unavoidable.

## Testing

- Library tests: `packages/smoothui/**/__tests__/` (Bun test with the Vitest compatibility API, Testing Library and vitest-axe).
- Docs and registry tests: `apps/docs/lib/__tests__/`, `scripts/*.test.ts` (risk suite).
- Browser smoke: `tests/browser/`. `docs-mobile.spec.ts` is flaky in CI; rerun the failed job before investigating.
- No `.only` / `.skip` in committed code; assertions inside `it()`.

### Do not weaken a check to pass it

The `Check Weakening` workflow fails a PR when a line it adds switches a check off: `.skip` / `.only` / `.todo` / `skipIf` in a test, a `biome-ignore` or `@ts-expect-error` without a reason, `@ts-ignore`, `continue-on-error`, `if: false`, `paths-ignore`, `|| true`, `--no-verify`, `--no-frozen-lockfile`, or a wider ignore in `biome.jsonc`, a test-runner config or `.gitleaksignore`. Rules and their tests: `scripts/check-weakening.ts`. Run it locally with `pnpm check:weakening` (diffs against `origin/develop`; pass `--base <ref>` for another base).

- Fix the failing check instead. A suppression with a real reason after the colon (`// biome-ignore lint/x: why`) passes.
- A legitimate exception is a human decision: explain each flagged line in the PR body, and the maintainer adds the `weakens-checks` label. Never add that label yourself.

## Git

- Integration branch is `develop`; `main` receives `develop` at release time.
- Catalogue badges are release-scoped. **New** is automatic for the last 14 days of additions; **Updated** requires an explicit `pnpm catalogue:badges mark <id> <slug...>` entry in the component PR. Do not mark fixes or reset badges on small releases. Only rotate the baseline for an explicitly featured catalogue release to `main`. See [Catalogue release badges](docs/contributing/catalogue-badges.md).
- Conventional Commits in English (`feat:`, `fix:`, `docs:`…).
- `main` requires an up-to-date branch (`gh pr update-branch <n>`) and every review thread resolved. CodeRabbit reviews PRs to `develop` and `main` (`.coderabbit.yaml`), so answer or resolve its threads before merging.
- Merging the `smoothui-cli` release PR does not publish it. The `Publish smoothui-cli` job waits for approval of the `npm-cli` environment. An agent may approve it only when the maintainer has already said yes to publishing that version. npm can take several minutes to serve it.

## Website changelog

- If a PR changes what users can see, install, or do on the site or in the registry, add or extend a dated entry in `apps/docs/content/docs/guides/changelog.mdx` and its matching notification in `apps/docs/lib/changelog-data.ts` in the same PR. Related changes can share one entry. For internal-only changes, mark the PR checklist item “not applicable.”
- Before promoting to `main`, compare the release diff and merged PRs with the last public entry. Fill any gaps before merging. Use the website release date, describe what changed for users, and link the source PRs. Release Please owns the package changelogs; they do not update the website.
- Run `pnpm test:risk` and check the new changelog anchor in the release preview. The test catches missing notifications from 4.0.0 onward and mismatched links or metadata for every listed notification. The diff review catches changes that were never written down.

<!-- friction-log:agents -->

## Friction log

Contributor and agent papercuts in this repository live as GitHub issues
labeled `friction`, not as files in the tree. A daily Grok Build Cloud Agent
investigates them.

When you hit a papercut you cannot — or should not — fix inside the current
change, file it before you forget:

```bash
gh issue create --repo educlopez/smoothui --title "Friction: …" --label friction --body-file -
```

Full policy and the investigator contract:
[`docs/contributing/friction-log.md`](docs/contributing/friction-log.md).
Harnesses that load skills on demand read the same policy from
`.claude/skills/friction-log/SKILL.md` or
`.cursor/skills/friction-log/SKILL.md`.

## Internal skill routing

Use the relevant project skills under `.agents/skills/<name>/SKILL.md`. These are contributor tools, not registry items. Start with `smoothui-design-system` for UI changes; check existing primitives before adding a new control. Read only the specialist guides that match the work:

| Work | Skill |
| --- | --- |
| Links, gestures, async states and feedback | `smoothui-microinteractions` |
| Physical folds, angular input and depth | `smoothui-tactile-geometry` |
| Animated decorative SVG illustrations, miniature objects and floating coffee marks | `smoothui-motion-illustrations` |
| SmoothUI mascot, new drinks, seasonal costumes and the live brand mark | `smoothui-mascot-wardrobe` |
| Photo distortion and Canvas 2D sampling | `smoothui-canvas-warp` |
| Rendering live DOM into canvas, with fallback | `smoothui-html-in-canvas` |
| GLSL fields, textures and WebGL lifecycle | `smoothui-shader-craft` |
| Choosing effects, material studies or scene changes | `smoothui-effect-craft`, `smoothui-material-lab`, `smoothui-transition-craft` respectively |
| Recreating a reference or verifying a visual change | `smoothui-visual-parity` |
| Adding, splitting, renaming or deleting catalogue entries | `smoothui-catalogue-release` |

## Demo craft

The docs use one opt-in sound layer for the UI, previews and demos.
Classic is the default collection; do not override the user's selection
in a child provider or bring back per-component audio players. Use
`useInterfaceSound()` for outcomes a generic click cannot infer, such as a
valid drop, a rejected file or a finished request. Decorative and autoplay
effects stay silent. Apply `data-sui-sound="off"` to dedicated audio audition
buttons or to controls that report their own outcome.

Use SmoothUI’s custom `Select` through `DemoOptionSelect` for dropdowns in Options and Examples, never a native `<select>`. A portalled menu belongs to its panel: selection keeps the panel open, and Escape closes the menu before the panel.

When a demo depicts a person, use a real photograph for the avatar or portrait
by default. Use a licensed or owned local image and record its source in
`docs/contributing/media-provenance/`. Reserve illustrations, initials and
gradient placeholders for deliberate art direction or a documented fallback
state, not the default demo.

Before adding or changing an example in `apps/docs/examples/`, read
`.agents/skills/smoothui-demo-craft/SKILL.md`. Keep explanatory copy in the docs,
not the demo stage; keep real component copy and accessible labels.

## Component index posters

The `/docs/components` index uses static WebP posters, not the live example. Updating a component is not done until its poster matches the example.

When you add a component or change `apps/docs/examples/<slug>.tsx`, recapture that slug before you finish. Follow `.agents/skills/capture-component-posters/SKILL.md` (Claude and Grok Build load the same skill through `.claude/skills/capture-component-posters` and `.cursor/skills/capture-component-posters`).

```bash
export PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright"
pnpm capture:posters --force --only <slug>
```

Run that outside the sandbox. Do not hand-edit `apps/docs/components/gallery/component-shots.ts`.
