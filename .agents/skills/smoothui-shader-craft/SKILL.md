---
name: smoothui-shader-craft
description: >-
  Create or troubleshoot SmoothUI WebGL shaders, procedural backgrounds, masked materials and image refraction; not for simple CSS transitions.
---

# Shader craft

Read packages/smoothui/lib/light-stage.ts first. Start a procedural field from iris-folds/index.tsx, a two-texture lens from refracted-compare/index.tsx (both under packages/smoothui/components). Reuse useLightStage when the program fits its contract; do not spawn a second render loop.

1. Choose what owns the effect: the whole surface, an image UV displacement, or the boundary of a real control. Map a meaningful input (progress, level, pointer, drag) to that quantity. Do not place an unrelated 3D object behind a control.
2. The stage supplies the GLSL header, size, pointer, time, amount, detail, grain and noise helpers. Supply vec3 paint(vec2 uv). Use (uv-.5)*size/min(size.x,size.y) for isotropic distances, not for sampling the photo. Never redeclare shared uniforms.
3. Build the field in passes: inspect a grayscale distance mask, then normals from finite differences, then the light response. Tie highlights to curvature or slope, not a constant white band. Avoid reversed smoothstep edges. For image effects derive cover coordinates from textureSize and stage aspect before displacement. Mix back to the original sample where mask or intensity is zero. Test a neutral ramp, skin tones and saturated greens for tint.
4. Keep shader source stable, update uniforms without recompilation, and pass reduced, paused and interactive explicitly. Keep a useful DOM/CSS surface visible until a successful frame. Check compile errors, context loss and cleanup on unmount. If a custom stage is necessary, cap backing pixels, stop offscreen and delete textures, buffers and programs.
5. Check the rendered canvas, not just the presence of its node. Compare two times, zero amplitude, edges and no WebGL. Inspect the emitted registry item for its local helper. For material direction consult smoothui-material-lab; for reference matching use smoothui-visual-parity.
