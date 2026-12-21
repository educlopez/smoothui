---
name: smoothui-material-lab
description: >-
  Translate an effect reference, shader or 3D material into reusable React UI
  and state transitions for SmoothUI. Use for water, fire, air, terrain,
  liquid controls, interactive surfaces, WebGL or React Bits Pro studies of
  text, backgrounds, galleries, interface, tactile 3D and cursor effects.
---

# From material to interface

Start with the product state, not the artwork. If the example is a sphere of
water, keep its waves, normals and optical model. Discard its sphere, camera
orbit, sky, pedestal, viewer and branding. Never put the original object behind a
button or crop a scene into a card. The control must still work with WebGL off.

## 1. Extract the mechanism

For a new collection, start on a blank stage. Specify a subject, value
structure, light source, rest pose and input response before opening a sibling
demo. Review a small still without its title: two pieces that only differ by
palette or frequency are one effect. Check the composition in portrait as well
as landscape. Reuse infrastructure after choosing the art, not before.

The local `lib/light-stage.ts` host handles a WebGL2 full-screen triangle,
elapsed active time, independent CSS fallback, pointer damping and image
textures. See Ember Coast for distance layers, Chroma Vault for a bent sample
coordinate, Porcelain Hills for derivative-limited detail and Glyph Bloom for
an interruptible state change. These are engineering references, not defaults
for new artwork. Set `fullCanvas` for edge-to-edge examples; constrain
`#poster-root` to a 4:3 stage narrower than 92% of the poster viewport.

Write a four-line contract before coding:

- Host and owner: e.g. native range, keyboard focus and value owned by React.
- Signal: e.g. remaining seconds / capacity, plus the rate of change for slosh.
- Boundary: e.g. the live fill edge inside the host radius, not an image mask.
- Fallback: e.g. clipped CSS fill, instant state change under reduced motion.

Inspect the source if public. Trace the data from inputs through simulation,
geometry, lighting and composition. Record what you can reuse and under which
license. If only a preview is public, describe visible behavior as observation;
don't claim to know the implementation or reuse paid source.

Useful studies, not installation dependencies:

- [Astra materials](https://github.com/TheOrcDev/4elements/tree/8a8064c8a951e30bb7f8f947e748db74b19308d0/apps/astra-6.3-max/src/elements):
  water packs height and three derivatives in a periodic texture. Reuse its
  gradient for the meniscus and rear interface. Replace radial intersections
  with a slab whose depth is relative to the fill edge. Preserve MIT notices.
- [Liquid Ether](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Backgrounds/LiquidEther/LiquidEther.tsx):
  for persistent wakes, separate velocity, divergence and pressure. Alternate
  read/write targets. Queue normalized input segments; stop frames when the
  interaction settles. Don't pay for a solver just to move a level.
- [Aurora](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Backgrounds/Aurora/Aurora.tsx):
  keep live settings separate from GPU initialization, follow input with
  time-based damping and gate work on visibility and motion preferences.
- [Spotlight Card](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Components/SpotlightCard/SpotlightCard.tsx):
  position a highlight in local coordinates. When a child has keyboard focus,
  follow its bounds rather than the last pointer location.
- [Tilted Card](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Components/TiltedCard/TiltedCard.tsx):
  distinguish a touch press from fine hover. Stop integration only when both
  displacement and velocity have settled.
- [Carousel](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Components/Carousel/Carousel.tsx):
  track the active pointer and capture the drag. For a single scalar like
  minutes, prefer a native range with a visible thumb and keyboard support.
- [Click Spark](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Animations/ClickSpark/ClickSpark.tsx):
  for short impulses, constrain drawing to the affected region and retire
  the frame loop when the last burst expires.
- [Count Up](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/TextAnimations/CountUp/CountUp.tsx):
  gate decorative counting on visibility. For real timers, display the
  deadline-derived value immediately instead of tweening each update.
- [React Bits Pro](https://pro.reactbits.dev/): use public gallery previews
  to identify an interaction, not as implementation evidence. Invent new
  art direction, content and code. Check redistribution rights independently.

## 2. Transfer it to the host

Start with `npx shadcn@latest add @smoothui/element-flow` if the mechanism
already exists. Mount the layer inside a positioned, clipped host. Keep a
single semantic control and place its label above the layer.

```tsx
import ElementFlow, { ElementTransition } from "@/components/smoothui/element-flow"

<button type="button" className="focus-ring relative isolate overflow-hidden rounded-full px-6 py-3 outline-none" onClick={toggle}>
  <ElementFlow material="water" direction="right" value={percent} />
  <span className="relative rounded-full bg-card px-2 text-foreground">{label}</span>
</button>

<ElementTransition active={expanded} material="air" before={summary} after={details} />
```

For a new material, reuse the existing renderer and the `shade(p,d,strength)`
contract. The field receives local coordinates, signed distance to the live
edge and amplitude. It returns linear radiance and coverage. The renderer
handles tone mapping, alpha, direction, pixel budget and exact endpoints.
Keep the same material for a meter and the reveal edge of a transition.
Use a persistent trigger outside both panels. Inactive content must be inert.

## 3. Prove it works

- At zero no material leaks. At full no gap remains. At rest the value is
  readable. Reverse mid-sweep, resize, turn motion off and disable WebGL.
- Test a short pill, tall track and wide panel with the same effect. If it
  only looks right in a square or a camera shot, redo the mapping.
- Capture the middle of the action, not just its start. Check console shader
  errors and confirm actual frames change. Stop hidden loops; dispose textures,
  geometry, programs, listeners and observers on unmount.
- For SmoothUI, follow smoothui-effect-craft for registration. Verify the
  installer includes every shader, dependency and notice. Make the example
  source match the rendered control. Never ship experimental geometry as a
  separate library unless it solves a different user task.

### Backgrounds and photo transforms: regression checks

- Inspect the live preview, static poster AND first/middle/last video frames.
  A rotating CSS fallback is not proof of a working shader. Check for the
  intended canvas, a nonzero buffer and changing pixels with controls hidden.
- For coherent reflective sheets, differentiate the displacement, then reflect
  strip lights about that normal. Vary roughness before adding noise. For
  filaments, antialias thread frequency with fwidth and apply grain once.
- Keep time as accumulated active deltas. A paused or hidden surface must
  resume its previous pose. Update size via ResizeObserver, not layout reads
  inside the render loop. Dispose GPU resources, not the canvas context that
  Strict Mode may reuse. A reduced-motion frame should retain the same art.
- Match object-cover source crops before sampling the raster. Bind one progress
  value to both reveal and highlights. Changing coverage must not trigger image
  fetches or rasterization. Test rapid reversal, cold image load and resize.
- Choose a single local photograph for before/after. Put renderer settings in
  DemoOptionsPanel. A range or toggle belongs on stage only if it is the real
  interaction. Wire that input in scripts/gallery-clip-recipes.mjs.

## 4. React Bits Pro field guide: pick a mechanism, not a mockup

Sample: 2026-12-12, four public previews from each of the six families in
[Components](https://pro.reactbits.dev/docs/components). All is a filter.
Not a census of every implementation. REA/CDP spot checks plus a Chrome DOM
pass at 1440 × 950: inspect the visible Preview tabpanel, or the iframe body
even for about:blank, after settling and after a pointer sweep. Do not count
the entire docs page. Three = canvas marked data-engine="three.js r181" (15);
Unmarked = canvas without that marker (3); No canvas = none observed (6),
not proof of CSS-only animation. No inference of GSAP, Motion, R3F, shader
source or simulation internals from a tag. Values are public preset readings,
not SmoothUI defaults. The last column is an original implementation plan,
not a claim about their code. Follow the host project's motion limits.

| Family | Reference | Observed | Public controls | SmoothUI recipe |
| --- | --- | --- | --- | --- |
| Text | [smoke-type](https://pro.reactbits.dev/docs/components/smoke-type) | Three | 0.90 s per glyph, 0.11 s stagger | Rasterize glyph coverage once. Sample a rising curl field weighted by (1−p); crossfade to selectable text at rest. For a status reveal, cap total time. |
| Text | [cipher-reveal](https://pro.reactbits.dev/docs/components/cipher-reveal) | No canvas | 1.40 s, rate 14 | Segment graphemes, seed substitutions by index and time bucket, lock each final glyph in order. Never scramble an actual secret. |
| Text | [text-morph](https://pro.reactbits.dev/docs/components/text-morph) | Three | 1.10 s, goo 0.10 em | Align two signed glyph masks by baseline, blend distances before thresholding. Reserve the wider label to avoid reflow. |
| Text | [spring-lettering](https://pro.reactbits.dev/docs/components/spring-lettering) | No canvas | 90 px reach, three echoes | Drive nearby graphemes with a distance-weighted impulse; take delayed samples of one spring, not four separate simulations. |
| Background | [shader-waves](https://pro.reactbits.dev/docs/components/shader-waves) | Three | speed 0.2, frequency 0.5 | Evaluate a phase field on aspect-correct coordinates. Couple amplitude to loading activity, never text opacity. |
| Background | [minimal-ripple](https://pro.reactbits.dev/docs/components/minimal-ripple) | Three | decay 0.80, cursor follow 0.90 | Keep a bounded list of presses. Expand damped annuli from each local point; normalize decay to elapsed time. |
| Background | [grain-wave](https://pro.reactbits.dev/docs/components/grain-wave) | Three | 25 waves, amplitude 0.85 | Accumulate antialiased line distances and apply one grain pass. Reduce frequency before reducing pixel density. |
| Background | [dappled-light](https://pro.reactbits.dev/docs/components/dappled-light) | Three | 28° window, wind 0.60 | Project drifting occlusion layers through a rotated aperture. Keep foreground text outside the lighting pass. |
| Gallery | [liquid-swap](https://pro.reactbits.dev/docs/components/liquid-swap) | Three | 2.5 s, pointer origin option | Cover-fit two textures independently. Grow a radial mask to the farthest corner and offset UVs only near its front. |
| Gallery | [comparison-slider](https://pro.reactbits.dev/docs/components/comparison-slider) | No canvas | 50% split, divider 3 | Use two aligned images, one clipped. Bind a native range to the split and handle. Disable inertia when precision matters. |
| Gallery | [elastic-reel](https://pro.reactbits.dev/docs/components/elastic-reel) | Three | 200 px influence, 2.40 magnification | Weight strip widths by proximity, renormalize their sum, integrate widths to get centers. Anchor the selected strip during resize. |
| Gallery | [pixel-reveal](https://pro.reactbits.dev/docs/components/pixel-reveal) | Three | grid 20, edge 0.20 | Quantize only the reveal threshold, not the image UVs. Seed a delay per cell and reverse the same progress field. |
| Interface | [frame-border](https://pro.reactbits.dev/docs/components/frame-border) | Three | 1 px line, 110 px glow | Compute a rounded-rectangle distance band in CSS pixels. Modulate only the border with progress; keep focus separate. |
| Interface | [shader-card](https://pro.reactbits.dev/docs/components/shader-card) | Three | 8° tilt, 4 px blur | Normalize pointer to card space and drive tilt and specular highlight from the same normal. Keep content in DOM. |
| Interface | [magic-transform](https://pro.reactbits.dev/docs/components/magic-transform) | No canvas | 18 particles, 4 s | Map source and target anchors into a shared SVG viewBox. Sample a path by progress; trigger completion from state, not a decorative particle. |
| Interface | [signature](https://pro.reactbits.dev/docs/components/signature) | Unmarked | aspect 2.40, speed 1 | Resample strokes by arc length. Draw a cached path up to progress with tapered width. Separate replay from input. |
| Tactile | [page-flip](https://pro.reactbits.dev/docs/components/page-flip) | No canvas | 1200 perspective, 0.55 s turn | Hinge two backface-hidden faces at the spine and peak shadow at 90°. Only the active face is interactive. |
| Tactile | [elastic-sticker](https://pro.reactbits.dev/docs/components/elastic-sticker) | Three | 80 px lift, 28° tilt | Project drag onto the peel axis. Bend only beyond the crease and cast a shadow from lift; release with a damped return. |
| Tactile | [keycaps](https://pro.reactbits.dev/docs/components/keycaps) | No canvas | 5 px travel, gap 8 px | Keep the base fixed. Translate the cap and reduce its visible side together on keydown or press. Reset on blur and cancel. |
| Tactile | [scratch-card](https://pro.reactbits.dev/docs/components/scratch-card) | Unmarked | 22 px brush, 60% threshold | Erase a mask along interpolated segments. Count newly covered coarse cells once; offer a keyboard reveal. |
| Cursor | [smooth-cursor](https://pro.reactbits.dev/docs/components/smooth-cursor) | Unmarked | 60 points, damping 0.50 | Follow input with a damped tip and a circular history. Resample by distance, thin by age and stop when settled. |
| Cursor | [glass-cursor](https://pro.reactbits.dev/docs/components/glass-cursor) | Three | 40 samples, refraction 0.30 | Sum decaying splats into a field. Offset a supplied texture along its gradient; do not assume arbitrary DOM can be sampled. |
| Cursor | [ribbon-trail](https://pro.reactbits.dev/docs/components/ribbon-trail) | Three | 1.90 s, taper 0.55 | Extrude paired vertices along smoothed path normals. Avoid flipped normals on sharp reversals; taper both width and alpha. |
| Cursor | [snapshot-trail](https://pro.reactbits.dev/docs/components/snapshot-trail) | Three | 18 maximum, 1.40 s lifetime | Pool thumbnails, emit by distance rather than frame, inherit bounded velocity and recycle expired entries. |

### Match and validate

1. Choose one row. Record input coordinates, bounds, aspect, trigger, resting
   state and completion. Compare the same gesture at the same viewport and DPR.
   For a loop match phase, not wall time. Hold random seeds fixed when possible.
2. Fit silhouette and timing before adding lighting. Sample 0/25/50/75/100%
   and the first frame after reversal. Compare landmark positions, front width,
   peak displacement, lag and settling time. For a spring, measure overshoot
   and time between peaks; for a trail, measure lifetime and spacing separately.
3. Proposed targets, not measured parity: edge error under 2 CSS px and event
   error under one frame at 60 Hz. For stochastic effects compare density and
   falloff rather than identical pixels. Report actual deltas or "not verified".
4. Test focus, touch, interruption, resize, 375 px width and reduced motion.
   Hide cursor-only layers on coarse input. Never replace the system cursor.
   If a shader fails, keep content and controls usable without it.

### Build a new effect

Combine one input with one field and one output. Examples for SmoothUI:

- **Proof lens**: comparison range + glass gradient. Keep the true split
  accurate; magnify only a narrow strip on the edited side. Arrow keys move it.
- **Export seam**: real progress + frame distance + pixel front. Light the
  completed perimeter and settle into a static check at success. No fake timer.
- **Contact sheet**: reel weights + page hinge. Keyboard focus widens a strip;
  activation folds it open. Keep one selected index and a reversible progress.
- **Undo ink**: signature path + smoke mask. On undo, erase backwards by arc
  length; use the same path for redo. The actual history state changes once.
