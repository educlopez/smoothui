# Home hero artwork

The Fold Tunnel manifest is `apps/docs/lib/hero-featured.ts`. Its textures
are separate from the catalogue posters: isolate the component on transparent
pixels. Do not copy a full demo frame, page backdrop, options panel, tab bar
or surrounding interface into a hero texture. A contained image or shader is
appropriate when it is the component itself, as with Aurora Curtain, Iris
Folds and Refracted Compare. The component's own material
(e.g. a book cover or a vinyl sleeve) stays intact.

The local artwork study used
`/lab/hero-art?scene=<slug>`. Add `&theme=dark` for artwork that depends on
foreground color, then register that slug in `HERO_DARK_ART`. Capture at
720 × 720 CSS px, DPR 2, with a transparent screenshot background. Crop to the
non-transparent artwork, preserve its aspect ratio, and center it on a
512 × 512 or 1024 × 1024 transparent WebP canvas with enough padding to
retain shadows. Use 1024 for detailed imagery and 512 for simple controls.
Power-of-two textures can use mipmaps in the WebGL 1 tunnel.

The capture uses the real SmoothUI examples or, where a demo adds surrounding
UI, the actual standalone component. Existing media credits still apply:
the vinyl sleeve comes from the home Sounds collection; the other illustrated
objects reuse their respective demo assets.
