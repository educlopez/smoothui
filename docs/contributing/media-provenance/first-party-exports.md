# First-party demo exports

All paths below are relative to `apps/docs/public/examples/`. No upload step,
external image transformation service or API key is required.

- `people/` and `animals/`: the 50 people and 18 animals from the [Troupe import](troupe-import.json).
  Inputs: the approved local `.media-staging/troupe-people-v2/` and
  `.media-staging/troupe-animals/` files. WebP quality 82, fitted inside
  800 × 1200 without enlargement, original proportions.
- `avatars/`: 192 × 192 WebP crops from the same people, quality 85. Align to
  the top except for Jun Park, Saoirse Flynn and Zara Ndiaye (center).
- `portraits/edu-calvo.webp`: existing author portrait, not a fictional identity.
- `app-icons/`: 59 transparent 192px PNGs from the existing MacOS Icon Gallery
  collection in `.media-staging/app-icons/`, selected by `packages/data/app-icons.ts`.
  The application marks belong to their respective owners.
- `product-captures/`: screenshots of this checkout on 2026-12-26 in Chrome,
  1440 × 920 at 1x, reduced motion, WebP quality 91. Capture both themes
  separately with the Next.js development indicator hidden. For `catalogue`,
  open `/docs/components/animated-tags` and select React and TypeScript in order.
  For `dashboard`, use the overview at `/preview/dashboard-template`.
