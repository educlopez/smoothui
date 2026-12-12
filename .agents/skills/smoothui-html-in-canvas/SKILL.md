---
name: smoothui-html-in-canvas
description: >-
  Prototype HTML-in-Canvas for SmoothUI when live DOM typography or controls must enter a canvas effect. Distinguish the experimental drawable DOM API from canvas image drawing.
---

# HTML in Canvas

## Extend the project renderer

Start with `packages/smoothui/lib/drawable-stage.ts`. Use `useDrawableStage` for a static DOM layout sampled by GLSL: `echo-basin` for press impulses, `rime-pane` for pointer history, `facet-drift` for event-only draws, `thermal-print` and `type-scanner` for replayable reveals. For a live control above the texture see `crystal-loupe` (artwork versus children).

- Keep the source and overlay siblings. The hook listens on the source's parent. The source remains semantic; an inert paint copy is not a second application. Avoid form data, embedded media, custom elements and animation inside a snapshot.
- Supply `vec4 effect(vec2 p)` with top-left UVs, premultiplied samples via `readAt`, CSS-pixel `size`, normalized `cursor`, `power` and normalized `time`. Each `trail[i]` stores UV and age in seconds. Use duration zero when only pointer changes require a frame.
- Inspect the output canvas after paint: `data-capture="drawable"` means native HTML; `image` means a single cover image. With neither, verify the original layout remains usable. Check a mid-frame and the settled frame; a successful texture upload alone is not proof of motion.
- Add the demo to HTML Canvas in meta.json, wire the replay or pointer gesture into the clip recipe, and verify the installed component resolves the shared lib registry dependency.

## When changing the adapter

Gate this path on a real need for DOM layout or typography in the rendered pixels. For photos and lens warps use smoothui-canvas-warp instead. For accessible interfaces keep the ordinary DOM as the baseline.

Before coding verify the current API in [Chrome technical concepts](https://developer.chrome.com/docs/web-platform/html-in-canvas/concepts) and test the actual browser. The proposal has changed. Do not assume support from a version string, require flags in the shipped demo, or silently use an old attribute spelling.

- First mount the live semantic content, including accessible names and focus states. Isolate the experiment in an adapter. Probe a disposable canvas and 2D context; test typeof ctx.drawElementImage === "function" after checking ctx. Do not claim support until a paint actually succeeds.
- In the drawable API revision, set content="drawable" on the canvas and drawable on the target element. A nested drawable is painted separately, not as part of the parent. Use local feature types and setAttribute rather than changing global React types or casting to any.
- On paint, clear and draw in visual order using ctx.drawElementImage(element, x, y). Account for the backing-store ratio once. Check whether the implementation already maps hit regions before applying transforms. Do not draw the same interactive node at several positions. Redraw on layout/font changes, not on every React render.
- Keep one active interaction tree. If capability, first paint or drawing fails, restore normal DOM without an invisible duplicate or a dead tab stop. Disconnect observers, cancel pending frames and remove listeners on cleanup. Reduced motion keeps a static useful layout.
- Verify with and without support. Compare a pointer hit at the painted edge and Tab/Enter at the same target, browser zoom, text wrapping and focus restoration. Record which path actually ran. A screenshot of fallback is not evidence that the enhanced path works.
