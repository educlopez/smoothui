---
name: smoothui-design-system
description: >-
  Use when building or reviewing SmoothUI docs, examples, forms and controls. Choose existing primitives and theme tokens before writing custom UI.
---

# Design system and composition

Start with the user's action. Locate the matching package in packages/smoothui/components and read its props and one example in apps/docs/examples. Check the rendered element, not just its name. Reuse the primitive rather than styling a second implementation.

| Need | First choice | Check |
| --- | --- | --- |
| One category from a finite list | select | Controlled value, onValueChange, options of {label,value}. See apps/docs/components/component-browser.tsx. Keep the empty value for All. |
| Search within the choices | combobox or responsive-combobox | Do not put an input inside a listbox option. |
| Actions, not values | dropdown-menu | Return focus on Escape. |
| Binary setting, continuous value | switch, slider | Preserve the form name, label and actual value. |
| Temporary detail | popover or dialog | Check portal stacking in an actual sidebar and under scroll. |
| Demo tuning only | apps/docs/examples/demo-options.tsx | Keep the controls outside the recorded scene. |

In docs import @repo/smoothui/components/<slug>. For an installable component, check sibling dependency packaging before composing. Do not copy a primitive into a demo. Keep native links and buttons for their semantics. A justified native fallback is different from styling a native select to resemble the DS: open it to check the menu.

Read AGENTS.md and apps/docs/app/smoothui.css. Use bg-card for raised surfaces; overlay-surface bg-popover text-popover-foreground owns floating shadows. Primary is a soft wash. Keep Nucleo in docs chrome, Lucide inside distributed controls. Never depend on docs-only variables in a registry item.

Verify an empty value, a long translated label, disabled state, keyboard focus, light/dark and narrow width. Measure badges in sidebar, card and page heading: inherited typography often inflates a pill. If a token really is missing, update both registry and CSS, then run the risk suite.
