---
name: smoothui-transition-craft
description: >-
  Design, implement or review SmoothUI React transitions. Use for state swaps,
  direction-aware navigation, feedback, text changes and new MotionSwitch presets.
---

# SmoothUI transition craft

Start with two actual states of one subject. Record the event, persistent focus
target, scene identity and back direction. Keep the host mounted. Do not add a
timer or new workflow just to show a transition.

## Pick the mechanism

- For a material sweep, install element-flow and import ElementTransition.
  Supply before and after panels, material (water, fire, earth or air) and
  active. Both panels stay mounted; keep the persistent trigger outside.
  For a decorative fill only, use the default ElementFlow inside a relative host.

- Value change: motion-switch with drum, badge, pop or status. Use digit-roll
  instead if unchanged digits must keep their positions.
- Navigation: page, panel, tab, sheet or banner. Set reverse from navigation
  intent, not the parity of the destination. Clip the travel at the viewport.
- Surfaces: modal, menu, card, stack, toast or skeleton. These are visual poses
  only. Keep the accessible dialog, menu or progress primitive in charge.
- Symbols: icon, check, stamp, flip, fold, hinge, tilt or zoom. Preserve the
  button's accessible name and focus ring outside the changing glyph.
- Text: reasoning or status for one line, per-word-crossfade for phrase changes.
  For a sweep across artwork use wave-shift. For image shaders check /docs/transitions.

Install with `npx shadcn@latest add @smoothui/motion-switch` after configuring
the registry, or use https://smoothui.dev/r/motion-switch.json as the item.

```tsx
import MotionSwitch from "@/components/smoothui/motion-switch"

<MotionSwitch scene={record.id} reverse={goingBack} preset="page" className="overflow-hidden">
  {record.title}
</MotionSwitch>
```

## Add a preset

For two-state UI check the named exports in motion-switch before adding
poses. Keep the component mounted and drive active from the real state.

- KeepsakeTransition: a physical metaphor like a record emerging from a sleeve.
  Model the pivot, occlusion and travel separately. A new keepsake must make
  sense with the user's own cover art, not just with the demo photo.
- PhotoTransition: choose a grid in photoEffects and a reversible tile pose.
  Keep the second image mounted behind it. Check the corners for seams.
- TypeTransition: stagger grapheme clusters, not UTF-16 code units. Use just
  one accessible copy of the active string.
- SymbolTransition: keep the actual control outside the decorative glyphs.
  Map a state change to a pose and a transient accent, not an infinite loop.
- StackTransition: give three persistent layers stable identities and explicit
  destinations. Keep any buttons or links outside the inert previews.

Register each effect in apps/docs/components/gallery/transition-recipes.ts,
test the new scene in both directions at 1× and 0.25×, and verify that the
React example uses the same effect. The installer ships source files directly
inside the motion-switch directory, not arbitrary nested folders.

For a single incoming and outgoing pose instead:

1. Name the semantic change. Compare against switchPresets before adding a key.
   Add a typed entry pose, for example { x: 12, rotateY: -8, originX: 0 }.
   Rest is identity. Derive inverse travel from direction; do not duplicate
   an entire renderer for the opposite direction.
2. For incompatible timing or geometry use a separate component. Use the shared
   250ms spring, bounce at most 0.1. Animate opacity and transforms, never layout,
   filters or a scale from zero. Keep the initial scene visible on first paint.
3. Use a stable scene key, not random keys. During overlap make the old scene
   inert and hidden from assistive technology. With reduced motion mount only
   the new scene. Keep announcements on a persistent parent when needed.
4. Exercise A to B to A before settling, repeated keys, long localized text,
   keyboard focus, 375px touch, both themes and reduced motion. Verify only
   the active scene is operable. Document the preset, add a gallery sample,
   run the tests and recapture any changed example.

Report which behavior belongs to the host and which belongs to motion.
