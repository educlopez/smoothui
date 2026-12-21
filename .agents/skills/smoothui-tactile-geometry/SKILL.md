---
name: smoothui-tactile-geometry
description: >-
  Create tactile SmoothUI paper folds, hinged surfaces, spinning emblems or 3D reels driven by pointer gestures. Use for disconnected seams or implausible perspective.
---

# Tactile geometry

Sketch one physical invariant before choosing CSS 3D, SVG or WebGL. Use packages/smoothui/components as the source of working examples.

- Folding Atlas: one scalar hinge angle drives every panel. With equal width w and alternating angles, project centre spacing as w*cos(angle) and alternate the sign of rotateY. Crop a single image across all leaves. Apply one shared perspective; avoid overflow clipping or opacity on a preserve-3d ancestor that would flatten the children. Put shadows on leaf faces, not a second floating image.
- Prism Reel: use angular distance from the active card. The horizontal displacement is radius*sin(angle), depth radius*(cos(angle)-1). Use the same signed position for projection, blur and focus. Rebase only after settling so a wrapped card never sweeps through the near plane.
- Spin Bloom: measure angle about the centre, unwrap the delta with atan2(sin(delta),cos(delta)), normalize momentum by elapsed time, stop velocity on a held release. Rotate the silhouette while the extrusion and light direction remain consistent. Tie scanline displacement to speed so it vanishes at rest.

Choose a real accessible control for the action. Keep pointer capture, a keyboard equivalent and a reduced-motion final pose. Inspect quarter, half and full travel, reverse midway, release outside and resize. Check seams with grid artwork before switching to photography. A cropped demo must still expose the grab area and focus ring.
