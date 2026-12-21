---
name: smoothui-motion-illustrations
description: >-
  Create and polish small decorative motion illustrations for SmoothUI
  landing sections. Use for animated SVG icons, miniature objects, floating
  coffee marks, iconos animados, ilustraciones de sección and cafés flotantes.
  Not for UI glyphs, controls or new mascot geometry.
---

# Miniature objects for SmoothUI

Read smoothui-design-system first. For a supplied reference follow
smoothui-visual-parity. Inspect the eight studies in
apps/docs/app/lab/motion-icons/icons.tsx at /lab/motion-icons, particularly
Signature for constrained motion. Visa is an unfinished study, not a motion reference. Use the actual
landing slot to judge size. Keep the picker in the lab; never import a lab
route from the site.

## Draw one readable object

- Integrate the object into the illustration's layout, not as a sticker
  floating over a corner. Give it a job: identify a row, demonstrate a
  control or move a part of the depicted tool. Menu miniatures replace
  the boxed glyph directly; don't add a second tile behind the artwork.
  Floating coffee costumes are a separate layer of section decoration.

- State the section meaning, silhouette, stationary anchor and moving part.
  A supporting object should explain the action (pen on paper, coin over a
  report). If it reads like a command or another feature, simplify it.
- Start at a 96-unit viewBox with a 64–76 unit silhouette. Check at 48 and
  96 CSS px. Compose the back plane, edge thickness, front plane and specular
  detail. Light from upper left; short contact shadow below touching layers,
  broader faint shadow under suspended elements. Round stroke joins.
- Use the approved Paper finish in apps/docs/components/illustrations/paper.css
  and library-preview.tsx: neutral paper, graphite and metal, with enamel
  driven by var(--color-brand) from the floating accent picker. Derive
  highlights by mixing with white. No fixed blue, red or dark brand-ink
  for decorative details. Use foreground for small readable text.
  Test a second palette without reloading. For tinted shader backgrounds
  see landing/accent-veil.tsx. Keep actual catalogue demos in their own colors.
- Put shared definitions once per scene; namespace paint servers, filters
  and clips with useId when multiple instances can coexist. Keep the defs
  in scope of material variables. Avoid nested shadows and clipped filters.
- For coffee costumes reuse FloatingCoffees or the original HolidayMark
  renderer from apps/docs/components/mascot, with COFFEE_OUTFITS ids.
  Compare with /lab/mascot-volume?v=1&outfit=espresso. Do not reconstruct
  the model from CostumeFront/Rear and SVG paths: those are flat fallbacks.
  Mount only near the viewport. Use smoothui-mascot-wardrobe for new silhouettes.

## Animate a mechanism, not the whole square

- Inspect idle, anticipation, contact, settle and interrupted exit. Name
  the invariant before choosing a renderer. Use an outer static SVG group
  for placement and a nested motion group for local movement. Pin the
  transform origin in viewBox coordinates to the real hinge or axle.
- Use one progress value for coupled parts. Derive a nib from
  getPointAtLength(progress * totalLength) on the actual ink path. Reveal
  an imprint at impact, not before. Keep a dial's case still. Match dash
  travel to a multiple of the dash period and use linear easing for loops.
- Do not inherit a spring for multi-keyframe sequences. Cancel pending beats
  on exit and restore from the current pose without replaying entry delays.
  Check rapid re-entry. Prefer a single action; repeat only while intended.
- Decorative art is aria-hidden and pointer-events-none, with no tab stop.
  Drive it from the real parent action or an ambient drift. Keep text and
  links unobstructed. Respect reduced motion, including blinks and CSS loops.
  In the test lab expose keyboard, fine hover and touch replay.

## Before handoff

Compare captures at rest, mid-action and release. Interrupt before contact,
re-enter, switch theme, test narrow widths and reduced motion. Check the
console and verify no duplicate SVG ids, overflow or layout shift. Run
targeted Ultracite and docs type checks. Report what was actually observed.
