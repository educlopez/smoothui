---
name: smoothui-mascot-wardrobe
description: >-
  Create, fit and verify low-poly 3D outfits for SmoothUI's animated cup mascot.
  Use for disfraces, isotipo, mascota, cafés, bebidas, Halloween, Christmas,
  summer, Valentine's Day or other themed variants, and for the flat-to-3D
  transformation. Not for general-purpose logo generation.
---

# SmoothUI mascot wardrobe

Work on the original SmoothUI cup, not a reskin of another character. Start in
`apps/docs/components/mascot/` and preview on the existing dev server at
`/lab/mascot-volume?v=1&outfit=<id>`. The lab and website share geometry.
Do not import the lab, the inspection slider, or reference fixtures into the site.
Do not replace an approved outfit to try a new one.

## Choose a silhouette before adding detail

- The two side protrusions are one lid rim, **not ears**. The hat IS the lid.
  There should be one projecting edge at the join, never a cap stacked on the
  old cup. Fit a new crown onto `fittedBrim` like Santa, or make the edge part
  of the shape like the lowest tier of the tree or the ski goggles.
- A hood is clothing, not a new animal. Keep the two rectangular eyes, **no
  mouth, nose or black visor**. Preserve exposed graphite through a real hole,
  tinted subtly using `reflectedTint`. Attach ears to the hood (flat polygon,
  thin extrusion, inset lining). Omit the straw unless it serves the concept.
- For drinks choose the actual vessel. A demitasse is short with an open
  handle, raised porcelain bowl and saucer. Whipped cream starts at eye level,
  not on a plastic lid. A glass can be straight-sided with continuous milk and
  syrup layers. Do not reserve space below the eyes for a smile.
- Pick one identifying silhouette and one secondary detail that survive at
  24–32 CSS px. For example: a folded witch hat with a buckle, a sunhat with a
  stripe, or a heart-shaped clasp on a wrap. These are directions, not required
  assets. Prefer broad matte facets, sparse bevels, distinct top/side tones
  and a restrained palette. Spend extra facets only on curved pieces.

## Implementation map

1. Register a stable kebab-case id and English label in `costumes.tsx`.
   Confirm the selector and URL resolve. Keep a new concept in the lab until
   the user wants it in rotation. The live sequence is `festive` in
   `live-costume.tsx`; do not change unrelated dates or navigation behavior.
2. Use `studio()` in `costume-mesh.ts`: x=0 on the cup axis, y down, z toward
   the viewer. d is **half** material depth, not a constant. `wrap` takes
   [y, halfWidth, halfDepth, optionalXOffset]. `plate` takes a contour, back z,
   front z and an optional through-hole. Use `ball` and `rod` sparingly.
   Reuse named pigments or add model-specific ones, not UI theme overrides.
3. For fitted themes update `fittedBody` and `dress` in `wardrobe-models.ts`.
   Use the local `lidBottom` coordinate (the fitted model rebases the mark by
   50 units). Existing special bodies and the camera/eye rig live in
   `holiday-costumes.tsx`. Take exactly one body path. Do not render a second
   underlying cup through a coat, hat, boot or saucer. For a drink add a
   recipe and a [top, bottom] eye window in `coffee-models.ts` and route it
   through `dress`. Check the union and all exhaustive records.
4. Rings wrap 360 degrees, including sides and back. Give a buckle or knot a
   front z beyond the maximum belt depth. Sink its back slightly into the belt.
   Never solve occlusion with DOM order, coplanar faces or fixed front/back
   swaps. Check where projected edges intersect at oblique angles.
5. The shared `Icon` owns the idle SVG, blink and nearby pointer gaze.
   `unfold.ts` folds meshes toward the eye anchor. Keep the eye rig separate
   from the morph targets. No edge-on flips, duplicated eyes or blank frames.
   Keep the lazy Three.js boundary, reduced motion, non-WebGL fallback,
   visibility suspension, cleanup, keyboard focus and the existing host action.

## Validation gate

Follow repository browser and hard-timeout rules; reuse one tab. Capture the
front (360), intermediate (15/55/325), both profiles (85/90/95 and 265/270/275)
and back (180). Zero restores pointer tracking. Inspect the images, not just
triangle counts. Sweep the pointer to all corners: neither eye may hit a rim,
hood wall or accessory. Compare v=1 with the two other depths. Inspect compact
size in light and dark. Check the flat pose, approach, mid-morph, leave early,
re-enter, settled state, keyboard and reduced motion. Verify no orphaned canvases.
If a feature only reads when enlarged, simplify before adding detail.

Run scoped Biome, docs TypeScript and the relevant browser checks in
`tests/browser/mascot.spec.ts`. Check the real navbar, scrolled navbar,
footer and docs when changing shared behavior. Report preview URL, what was
actually verified and any limitations. No auto-commit, PR or deploy.
