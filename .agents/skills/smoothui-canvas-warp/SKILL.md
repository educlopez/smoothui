---
name: smoothui-canvas-warp
description: >-
  Build continuous image warps, curved carousels and Canvas 2D lenses in SmoothUI. Use for visible seams, incorrect distortion or drag sampling.
---

# Continuous canvas projection

Use packages/smoothui/components/flex-reel/index.tsx as the local projection example. Keep the exposed selection and buttons in React; carry the continuous position outside React. For actual HTML sources consult smoothui-html-in-canvas.

1. Draw the flat image first. Record source dimensions, cover crop, target aspect and the invariant (flat centre, fixed hinge, or lens boundary). Keep natural image colour.
2. Map each destination pixel back to a source coordinate. For a side panel let u run from the inner edge to the outer edge. A useful starting curve is u + k*u*(1-u), abs(k)<1 so adjacent columns stay ordered and endpoints stay fixed. Mirror the coordinate system, not the photograph. Derive the clip silhouette from the same magnification as the sampler.
3. Work in backing pixels. Use ResizeObserver, cap DPR, and skip zero-size boxes. Preload once, redraw on decode, cancel stale callbacks. Avoid a DOM node per slice. For full-frame two-axis sampling or high CPU, move the field into a fragment shader instead.
4. During a swipe capture the initiating pointer, ignore secondary pointers, release on cancel, suppress the following click only after a drag. Retain vertical scrolling. Wrap indices at sampling time so last-to-first follows the short path. Keep focus and aria-pressed in sync.
5. Inspect a grid and a photograph at rest, half drag, release, interruption and wraparound. Test one item, an empty list, resize, 1x and 2x. Look for seams at actual size. Verify reduced motion can select immediately without coasting.
