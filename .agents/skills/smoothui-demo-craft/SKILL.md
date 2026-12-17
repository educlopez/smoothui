---
name: smoothui-demo-craft
description: >-
  Build or clean up a SmoothUI component demo in apps/docs/examples. Use
  whenever adding a component example, preview, showcase, or lab experiment.
version: "0.4.2"
---

# SmoothUI demo craft

Use with `smoothui-component-craft`. Adapt the portfolio lab's one-idea stage
and control panel; do not copy portfolio application state into a library demo.

1. **One scene, one idea.** Put the real component in the foreground, with
   realistic marks or imagery if they explain the interaction. No demo titles,
   instructions, captions, repeated state samples, or marketing copy inside
   the stage. Preserve the component's actual content and accessible names.
   Put explanations in the docs. Check the default without reading the docs.
   For transitions use two distinct states of the same subject at the same
   size. Skip mock dashboards, explanatory labels and decorative toolbars.
   Browse the static catalogue as well as the clips. Give every transition a
   distinct opening image, use local reviewed images or original fictitious
   marks for visual examples, and avoid numbering rows just to fill a stage.
2. **Separate the controls.** Use SmoothUI’s custom `Select` through `DemoOptionSelect` for dropdowns in Options and Examples, never a native `<select>`. A portalled menu belongs to its panel: selection keeps the panel open, and Escape closes the menu before the panel. Use one compact token-based panel separate from the
   stage. Use segmented buttons for a few modes, a select for a longer list,
   switches for toggles, and labelled sliders for continuous values. Use text
   only when it is the shortest clear control label. Include Reset and
   Randomize only when the number of independent settings makes them useful.
   Pick a good default; if a demo runs itself, stop when the visitor takes over
   and don't autoplay with reduced motion.
   Record only the stage, without Options. Check the poster and moving frames
   at card size; a non-empty recording can still show the fallback or crop the
   main interaction.
   Use real, locally served photographs for human avatars and portraits in the
   default demo. Record the owned or licensed source under
   `docs/contributing/media-provenance/`; initials, illustrations and gradients
   are for intentionally illustrated art direction or explicit fallbacks.
   Wait for imagery to decode and check the composition at actual card size.
   For marks in round or square buttons, constrain both dimensions and leave
   optical padding around the path.
3. **Use real interactions.** Provide keyboard and touch equivalents. Keep
   focus visible, click targets at least 40 px, and test a 375 px viewport.
   Use the shared `DemoOptionsPanel` and its row controls in
   `apps/docs/examples/demo-options.tsx`. Dock them at the bottom right of
   the live canvas using the shared portfolio float surface (graphite, 10 px
   outer radius, 4 px trigger radius). Every
   options panel starts behind the labeled icon button, regardless of how
   many controls it contains. Keep the button pinned while the panel expands;
   measure both sizes with the options mounted but inert while closed.
   Escape closes it and restores focus to the button,
   and reduced motion makes the change instant. Keep native input semantics
   and the demo's existing state handlers. Use one padding layer per surface;
   avoid stacking card, group and row insets. Shader light and artwork can have
   their own palettes.
   The preview is the canvas and already has a dotted backdrop. Layout shells
   are transparent; do not replace the backdrop with another neutral fill.
   Paint behind the subject only when the image, shader, lighting substrate,
   or a transition of that backdrop is itself part of the effect. Let the
   scroll port, pointer tracking and physical bounds fill the stage; never
   draw an inset card just to hold the example. Put reset, replay, and state
   inspection in Options, not in loose stage buttons. Use `--demo-stage-height` for the
   scene or `ExperimentCanvas` when you need drag bounds and controls. A
   real card, ticket, field or modal keeps its own natural size and padding;
   that is the subject, not a second canvas. Verify that gestures and
   effects reach the preview boundary at desktop and mobile widths.
4. **Verify the preview.** Open both the docs example and `/preview/<slug>`.
   Check default, interaction, keyboard, dark/light and reduced motion. Capture
   its poster with `capture-component-posters` and confirm the gallery crop.
   Verify the embedded docs view too: a standalone white tab cannot prove that
   the shared dotted canvas is visible through the example.
   Run the scoped lint, types and registry check. Don't commit unless asked.

References: `apps/docs/examples/ai-orb-face.tsx`, `shader-tint.tsx`, and the
portfolio's `src/components/prototypes/AGENTS.md`.
