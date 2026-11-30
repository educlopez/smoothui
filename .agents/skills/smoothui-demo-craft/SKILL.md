---
name: smoothui-demo-craft
description: >-
  Build or clean up a SmoothUI component demo in apps/docs/examples. Use
  whenever adding a component example, preview, showcase, or lab experiment.
version: "0.4.1"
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
2. **Separate the controls.** Use one compact token-based panel separate from the
   stage. Use segmented buttons for a few modes, a select for a longer list,
   switches for toggles, and labelled sliders for continuous values. Use text
   only when it is the shortest clear control label. Include Reset and
   Randomize only when the number of independent settings makes them useful.
   Pick a good default; if a demo runs itself, stop when the visitor takes over
   and don't autoplay with reduced motion.
   Record only the stage, without Options. Check the poster and moving frames
   at card size; a non-empty recording can still show the fallback or crop the
   main interaction.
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
   Physical demos can opt into `fullCanvas` and use `ExperimentCanvas`: only the
   visible preview boundary may clip the motion, not a smaller centred card.
   Pass its boundary to movable objects so they stay reachable when released.
4. **Verify the preview.** Open both the docs example and `/preview/<slug>`.
   Check default, interaction, keyboard, dark/light and reduced motion. Capture
   its poster with `capture-component-posters` and confirm the gallery crop.
   Run the scoped lint, types and registry check. Don't commit unless asked.

References: `apps/docs/examples/ai-orb-face.tsx`, `shader-tint.tsx`, and the
portfolio's `src/components/prototypes/AGENTS.md`.
