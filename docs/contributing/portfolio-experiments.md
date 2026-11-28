# Portfolio ports and experiment candidates

Use **Experiments** for playful interactions that are useful as installable
pieces, but are not navigation, form or app-layout primitives. Keep technical
surfaces such as Shader Tint in their functional categories. Compare behavior
and data contracts before adding a second component.

| Portfolio source | Nearest SmoothUI component | Next step |
| --- | --- | --- |
| `island/dynamic-island.tsx` | Dynamic Island and site bar | Shared shell and light ported. The demo covers all eight portfolio scenes in the same shell, with a tour. Spotify and reading use local samples; they do not require portfolio services. |
| `prototypes/shader-tint` | Shader Tint | Ported as an installable two-layer shader, with consumer-supplied icons and palettes. |
| `link-preview.tsx` | Rich Popover | Added caller-supplied image content. Hover preview and remote screenshot loading are separate behavior; do not send links to a service without explicit opt-in. |
| `sections/projects-canvas` | Pixel Brush Canvas | Keep the drawing primitive. Prototype Project Desk separately for movable media, annotations and erasing. |
| `about/vinyl.tsx` | Breakable Vinyl | Ported with disc extraction, throw momentum, independently draggable shards, and procedural audio. |
| `cards/stack-widget.tsx`, `stack.tsx` | Folder Reveal, Time Machine Stack | Compare the folder open/close gesture and item API. Improve the existing folder if the constraints fit. |
| `about/sticker.tsx`, `about/scrapbook.tsx` | Peelable Sticker | Ported separately from passive galleries. Includes the fold, peel, toss, optional tears and procedural audio. |

## Demo review

The current catalog has 184 entries. The source scan covered 296 TSX files
under `apps/docs/examples`, including canvas variants and shared helpers.
It found 73 files with paragraphs, headings, captions or small print before
cleanup. Those nodes were reviewed for purpose: explanatory stage text was
removed; realistic component content, chart labels, captions serving as
controls, media attribution and live announcements were retained. Explanations
belong in the corresponding documentation.

The changed component examples were recaptured in the gallery. The common
controls for physical experiments keep Sound and Reset outside the scene.
This review does not replace keyboard, touch and reduced-motion checks for
every existing interaction; those checks require running the individual demo.
