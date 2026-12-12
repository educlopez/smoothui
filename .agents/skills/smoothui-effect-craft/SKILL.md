---
name: smoothui-effect-craft
description: >-
  Choose, tune or build a SmoothUI React effect library for borders, liquid
  geometry, audio, optics, kinetic type, gauges or metallic surfaces. Use for new effects,
  custom variants, and reducing the motion or rendering cost of an effect.
---

# SmoothUI effect craft

## Choose before building

For material studies, start with smoothui-material-lab. Transfer the underlying
field to the host's shape and real input. Never present an isolated reference
object or its camera view as a control background.

Start with a task a visitor can complete, not an isolated animation or an
options panel. For Libraries, ship the actual working example under
`apps/docs/components/gallery/libraries/` and expose that same file via
`sources.ts`. Accept media as props. Verify the copied CSS, audio playback,
or selection result, not just the intermediate frames. Leave optical
experiments in the full catalogue until they have a convincing product use.

Identify the host, state owner, visual bounds, input signal and static fallback.
Ask for the missing signal instead of inventing a product interaction. Choose one
primary effect per region. Do not layer a moving rim over a moving reflection.

| Intent | Install | Public controls | Fallback |
| --- | --- | --- | --- |
| Waiting or active perimeter | prism-beam | active, reverse, glow, spectrum, thickness 1–8 | still gradient |
| Connected droplets | liquid-cluster | expanded, layout row or fan | final positions |
| Recording or playback | voice-tide | level 0–1 or peaks and progress 0–1 | static level |
| Scene handoff | wave-shift | scene, direction up/right/center, origin 0–100 | next scene |
| Material highlight | alloy-surface | finish silver/rose/titanium | fixed light |
| Photo comparison | lenticular-print | value 0–100, strips 4–32 | direct scrub |
| Collection cover | paper-fan | images 1–7, spread 0–140 | settled prints |
| Progress | tidal-gauge | value 0–100, active | still waterline |
| Fill a control or card | element-flow | material water/fire/earth/air, value 0–100 | CSS gradient |
| Reveal another view | element-flow (ElementTransition) | before, after, active, material | wipe, instant with reduced motion |

### Compose a new interaction

- For optical effects separate the aperture from the artwork. Use a single
  image per source and move its mask, not a row of independently loaded crops.
  Keep the original framing at both endpoints. Use local, reviewed imagery in demos.
- For a field of marks, assign each mark an identity before calculating its
  position. Keep the same nodes between poses. Hide visual copies; expose one
  accessible label or one real front face, not a screen reader echo.
- A value that represents progress is not a slider. Use a labelled progressbar
  for read-only feedback and a native range for an editable value. Check the
  zero, midpoint, maximum and non-finite cases before tuning the spring.

With the SmoothUI registry configured, run `npx shadcn@latest add @smoothui/<slug>`.
Otherwise use `npx shadcn@latest add https://smoothui.dev/r/<slug>.json`.
Inspect the installed source before changing it. Never overwrite local changes.
For an audio visualization accept a normalized level; do not request the microphone.
For a calmer effect prefer a paused rim, a smaller thickness or one restrained tint.

## Author a new family

1. Write a contract: signal → clamped value → geometry → resting frame.
   Example: progress 0–1 → scaleX with left origin → stationary filled track.
   Prefer extending one existing geometry via typed presets to forking the engine.
2. Keep the semantic control outside decoration. Forward native props and ref;
   merge className with cn. Decorative layers are aria-hidden and non-interactive.
   Isolate stacking, constrain paint and use useId for each SVG filter.
3. Keep token-based gradients and filters static. Animate transform or opacity
   with motion/react and shared animation constants. Use motion values for continuous
   pointer input, only on hover-capable fine pointers. Pause loops offscreen, clean up
   observers and useReducedMotion for an instantaneous or still alternative.
4. In SmoothUI follow smoothui-component-craft, smoothui-demo-craft and
   capture-component-posters. Register the slug in the relevant family in
   apps/docs/components/gallery/gallery-page.tsx. In a consumer project keep
   the new source alongside the installed items and do not edit the registry.
5. Test two instances, invalid numeric input, paused state, unmount, light and dark,
   keyboard and 375px touch. Compare first frame and midpoint. Check the registry
   JSON includes shared helpers and tokens and no workspace-only imports.

Return the edited paths, installation command, a minimal usage example and checks.
Do not claim a permission, shader, audio source or native port that was not built.
