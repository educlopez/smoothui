const click = (name) => ({ kind: "click", name, role: "button" });
const hoverText = (name) => ({ kind: "hoverText", name });
const sweep = (name) => ({ kind: "sweep", name });
const pressed = (name) => ({ kind: "keypress", name });
const control = (role, name, key) => ({
  key,
  kind: key ? "key" : "click",
  name,
  role,
});
const select = (selector) => ({ kind: "click", selector });

export const recipes = new Map([
  [
    "field-passport",
    {
      beforeHovers: [
        { delay: 0, hover: true, name: "Open" },
        { delay: 490, hover: true, name: "Open" },
      ],
      frameMs: 42,
      kind: "click",
      minDelta: 0.0007,
      ms: 4240,
      name: "Open",
      thenClicks: [
        { delay: 650, hover: true, selector: "[data-passport-ticket]" },
        { delay: 490, hover: true, name: "Lisbon departure" },
        { delay: 680, name: "Close" },
      ],
    },
  ],
  [
    "word-relay",
    {
      dragPath: [
        { dx: -42, dy: -34, hold: 140 },
        { dx: -94, dy: -57, hold: 270 },
        { dx: 36, dy: -60, hold: 230 },
      ],
      frameMs: 34,
      kind: "drag",
      minDelta: 0.0007,
      ms: 2300,
      selector: "[data-relay-word]",
      startX: 0.5,
      startY: 0.5,
    },
  ],
  [
    "anatomy-deck",
    {
      frameMs: 42,
      kind: "click",
      minDelta: 0.001,
      ms: 2600,
      name: "Explode",
      thenClicks: [{ delay: 1150, name: "Assemble" }],
    },
  ],
  [
    "template-pitches-template",
    {
      frameMs: 60,
      kind: "click",
      minDelta: 0.001,
      ms: 5200,
      name: "Reply",
      thenClicks: [
        { delay: 700, name: "Write with AI" },
        { delay: 800, name: "Commission it" },
      ],
    },
  ],
  [
    "template-workshop-template",
    {
      frameMs: 60,
      kind: "click",
      minDelta: 0.001,
      ms: 6200,
      name: "Catch up",
      thenClicks: [{ delay: 2400, name: "Draft a reply" }],
    },
  ],
  [
    "template-dashboard-template",
    {
      frameMs: 60,
      kind: "click",
      minDelta: 0.001,
      ms: 4400,
      name: "Customers",
      thenClicks: [
        { delay: 1300, name: "Settings" },
        { delay: 1300, name: "Overview" },
      ],
    },
  ],
  [
    "attachment-fill",
    {
      fixture: "glacial-lagoon.webp",
      frameMs: 42,
      kind: "attachFiles",
      minDelta: 0.001,
      ms: 3100,
      selector: 'input[type="file"]',
      thenClicks: [
        { delay: 1840, hover: true, name: "Remove glacial-lagoon.webp" },
      ],
    },
  ],
  [
    "backplate-composer",
    {
      frameMs: 44,
      kind: "click",
      minDelta: 0.001,
      ms: 2700,
      name: "Connect apps",
      thenClicks: [{ delay: 690, name: "Request approval" }],
    },
  ],
  [
    "barcode-scan",
    {
      frameMs: 34,
      hoverAt: { x: 110, y: 29 },
      kind: "hover",
      minDelta: 0.0007,
      ms: 1750,
      name: "Scan checkout barcode",
      thenClicks: [{ delay: 650, name: "Scan checkout barcode" }],
    },
  ],
  [
    "corner-tabs",
    {
      frameMs: 43,
      kind: "curvedTabs",
      labels: ["First Light · Alpine Journal", "Atlas", "Waterlines"],
      minDelta: 0.001,
      ms: 3200,
    },
  ],
  [
    "dock-ledger",
    {
      beforeHovers: [
        { delay: 0, hover: true, name: "Home" },
        { delay: 350, hover: true, name: "Discover" },
        { delay: 350, hover: true, name: "Notebooks" },
        { delay: 350, hover: true, name: "More" },
        { delay: 280, hover: true, name: "More" },
      ],
      frameMs: 43,
      kind: "click",
      minDelta: 0.003,
      ms: 4600,
      name: "More",
      thenClicks: [
        { delay: 620, name: "Notebooks" },
        { delay: 540, name: "Back" },
        { delay: 530, name: "Settings" },
      ],
    },
  ],
  [
    "linked-columns",
    {
      dragPath: [
        { dx: 63, dy: 0, hold: 350 },
        { dx: 104, dy: 0, hold: 290 },
      ],
      frameMs: 44,
      kind: "drag",
      minDelta: 0.003,
      ms: 3100,
      name: "Resize all columns at Workbench",
    },
  ],
  [
    "paper-toss",
    {
      dragPath: [
        { dx: 21, dy: -74, hold: 290 },
        { dx: 0, dy: -132, hold: 280 },
      ],
      frameMs: 42,
      kind: "paperToss",
      minDelta: 0.001,
      missPath: [{ dx: 89, dy: -68 }],
      ms: 5600,
      name: "Toss Alpine study.png into the bin",
      thenClicks: [{ delay: 700, name: "Undo" }],
      wide: true,
    },
  ],
  [
    "prism-mosaic",
    {
      dragPath: [
        { dx: -73, dy: 21, hold: 450 },
        { dx: 55, dy: -27, hold: 400 },
      ],
      frameMs: 44,
      kind: "drag",
      minDelta: 0.001,
      ms: 3850,
      requireWebgl: true,
      selector: "[data-prism-mosaic]",
    },
  ],
  ["step-layers", { frameMs: 44, kind: "auto", minDelta: 0.001, ms: 4600 }],
  [
    "velocity-prints",
    {
      kind: "scroll",
      ms: 2400,
      poster: 0,
      scrollStep: 44,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "assembly-loader",
    { frameMs: 46, kind: "auto", minDelta: 0.001, ms: 3900, zoom: 1.24 },
  ],
  [
    "bow-slider",
    {
      dragPath: [
        { dx: 76, dy: 38, hold: 190 },
        { dx: 125, dy: 64, hold: 250 },
        { dx: 156, dy: 42, hold: 230 },
      ],
      frameMs: 44,
      kind: "drag",
      minDelta: 0.002,
      ms: 3250,
      selector: '[aria-label="Intensity"]',
      startX: 0.31,
      startY: 0.5,
    },
  ],
  [
    "folder-cascade",
    {
      dragPath: [
        { hold: 370, selector: '[data-folder-path="root"]' },
        { hold: 360, selector: '[data-folder-path="1"]' },
        { hold: 360, selector: '[data-folder-path="1.1"]' },
        { hold: 460, selector: '[data-folder-path="1.1.1"]' },
      ],
      frameMs: 50,
      kind: "drag",
      minDelta: 0.003,
      ms: 4250,
      name: "Move December.pdf",
    },
  ],
  [
    "hinged-photo",
    {
      dragPath: [
        { dx: -58, dy: 0, hold: 300 },
        { dx: -122, dy: 0, hold: 250 },
      ],
      frameMs: 44,
      kind: "drag",
      minDelta: 0.004,
      ms: 3900,
      selector: '[data-hinged-grab="cover"]',
      thenClicks: [
        {
          delay: 740,
          dragPath: [
            { dx: 60, dy: 0, hold: 260 },
            { dx: 123, dy: 0, hold: 280 },
          ],
          selector: '[data-hinged-grab="inner"]',
        },
      ],
    },
  ],
  [
    "hold-ring-button",
    {
      dragPath: [{ dx: 0, dy: 0, hold: 480 }],
      frameMs: 43,
      kind: "drag",
      minDelta: 0.002,
      ms: 3100,
      name: "Next episode",
      thenClicks: [
        {
          delay: 370,
          dragPath: [{ dx: 0, dy: 0, hold: 980 }],
          name: "Skip",
        },
      ],
      zoom: 1.33,
    },
  ],
  [
    "liquid-grip",
    {
      dragPath: [
        { dx: 0, dy: 76, hold: 300 },
        { dx: 0, dy: 44, hold: 260 },
      ],
      frameMs: 42,
      kind: "drag",
      minDelta: 0.002,
      ms: 3100,
      name: "Resize Message",
      startX: 0.52,
      startY: 0.62,
    },
  ],
  [
    "notched-option",
    {
      frameMs: 43,
      kind: "click",
      minDelta: 0.002,
      ms: 2250,
      selector: 'label:has(input[type="checkbox"])',
      thenClicks: [
        { delay: 710, selector: 'label:has(input[type="checkbox"])' },
      ],
    },
  ],
  ["ripple-mesh", { frameMs: 45, kind: "auto", minDelta: 0.001, ms: 3900 }],
  [
    "route-matrix",
    {
      frameMs: 47,
      kind: "click",
      minDelta: 0.002,
      ms: 2800,
      name: "Balanced",
      thenClicks: [{ delay: 720, name: "Quality" }],
    },
  ],
  [
    "gel-type",
    {
      dragPath: [
        { dx: -37, dy: 38, hold: 290 },
        { dx: -62, dy: 67, hold: 340 },
        { dx: -37, dy: 39, hold: 160 },
      ],
      frameMs: 42,
      kind: "drag",
      minDelta: 0.002,
      ms: 3100,
      requireWebgl: true,
      selector: "[data-gel-type] [data-glyph]",
      startX: 0.77,
      startY: 0.145,
    },
  ],
  [
    "certificate-stack",
    { frameMs: 43, kind: "auto", minDelta: 0.008, ms: 2700, poster: 1 },
  ],
  [
    "detent-picker",
    {
      dragPath: [
        { dx: 0, dy: -19, hold: 120 },
        { dx: 0, dy: -45, hold: 270 },
      ],
      kind: "drag",
      ms: 2500,
      selector: 'input[type="range"]',
      startX: 0.5,
      startY: 0.5,
    },
  ],
  [
    "field-trace",
    {
      kind: "click",
      ms: 3100,
      name: "Explains",
      thenClicks: [
        {
          delay: 600,
          fill: "studio@example.com",
          selector: 'input[type="email"]',
        },
        { delay: 600, name: "I agree to the terms", role: "checkbox" },
      ],
    },
  ],
  [
    "filament-timer",
    {
      frameMs: 48,
      kind: "auto",
      minDelta: 0.003,
      ms: 3200,
    },
  ],
  [
    "invoice-pleat",
    {
      kind: "click",
      ms: 2800,
      name: "Get invoice",
      thenClicks: [
        {
          delay: 880,
          key: "Escape",
        },
      ],
    },
  ],
  [
    "measure-lens",
    {
      dragPath: [
        {
          dx: 100,
          dy: 60,
          hold: 110,
        },
        {
          dx: 240,
          dy: 154,
          hold: 610,
        },
      ],
      kind: "drag",
      ms: 2600,
      selector: 'button[aria-label^="Measure the layout"]',
      startX: 0.19,
      startY: 0.19,
    },
  ],
  [
    "photo-reflow",
    {
      kind: "click",
      ms: 3400,
      name: "Feature",
      thenClicks: [
        {
          delay: 550,
          name: "Row",
        },
        {
          delay: 650,
          name: "Terracotta dunes",
        },
        {
          delay: 610,
          key: "Escape",
        },
      ],
    },
  ],
  [
    "pixel-cascade",
    {
      kind: "click",
      ms: 3100,
      name: "Vibe Obsidian Glow",
      role: "combobox",
      selector: '[role="combobox"]',
      thenClicks: [
        {
          delay: 560,
          name: "Cobalt Haze",
          role: "option",
        },
        {
          delay: 560,
          selector: '[role="combobox"]',
        },
      ],
    },
  ],
  [
    "rail-drawer",
    {
      kind: "hover",
      ms: 2900,
      name: "Projects",
      thenClicks: [
        {
          delay: 500,
          hover: true,
          name: "Library",
        },
        {
          delay: 530,
          name: "Collections",
        },
      ],
    },
  ],
  [
    "stretch-stepper",
    {
      dragPath: [{ dx: 45, dy: 0, hold: 300 }],
      kind: "drag",
      ms: 4100,
      selector: '[aria-label^="Current value:"]',
      startX: 0.5,
      startY: 0.5,
      thenClicks: [
        {
          delay: 450,
          dragPath: [{ dx: -45, dy: 0, hold: 280 }],
          selector: '[aria-label^="Current value:"]',
          startX: 0.5,
          startY: 0.5,
        },
        {
          delay: 440,
          dragPath: [{ dx: 0, dy: 37, hold: 235 }],
          selector: '[aria-label^="Current value:"]',
          startX: 0.5,
          startY: 0.5,
        },
        { delay: 360, name: "Reset to zero" },
      ],
    },
  ],
  [
    "week-rail",
    {
      dx: -185,
      dy: 0,
      kind: "drag",
      ms: 1750,
      poster: 0,
      selector: "[data-week-rail]",
    },
  ],
  [
    "seat-sightline",
    {
      kind: "click",
      ms: 4350,
      name: "Preview",
      poster: 0,
      role: "button",
    },
  ],
  [
    "echo-basin",
    { kind: "click", minFrames: 2, ms: 2200, poster: 6, selector: "img" },
  ],
  ["facet-drift", { kind: "pointer", ms: 2300, requireWebgl: true }],
  ["rime-pane", { kind: "pointer", ms: 2500, requireWebgl: true }],
  [
    "thermal-print",
    { kind: "click", minFrames: 2, ms: 2400, poster: 0, selector: "button" },
  ],
  [
    "type-scanner",
    { kind: "click", minFrames: 2, ms: 2200, poster: 12, selector: "button" },
  ],
  [
    "particle-atlas",
    { kind: "click", minFrames: 1, poster: 0, selector: "button" },
  ],
  [
    "width-switch",
    { kind: "click", minFrames: 1, name: /260px/, poster: 0, role: "button" },
  ],
  ["crystal-lettering", { kind: "pointer", minFrames: 1, ms: 2800 }],
  ["kinetic-echo", { kind: "pointer", minFrames: 1, ms: 2100 }],
  ["lens-line", { kind: "pointer", minFrames: 1, ms: 2100 }],
  [
    "ripple-mark",
    { kind: "click", minFrames: 1, ms: 2100, selector: "button" },
  ],
  [
    "marker-swipe",
    { kind: "hover", minFrames: 1, poster: 0, selector: "mark button" },
  ],
  [
    "ink-studio",
    {
      kind: "draw",
      minFrames: 1,
      name: "Ink brand",
      poster: 0,
      selector: 'svg[aria-label="Drawing area"]',
    },
  ],
  [
    "helpful-pulse",
    {
      kind: "click",
      minFrames: 1,
      ms: 3100,
      name: /^Helpful$/,
      poster: 0,
      role: "button",
      thenClicks: [
        {
          delay: 430,
          fill: "Clear examples",
          name: "Comment",
          role: "textbox",
        },
        { delay: 420, name: "Send comment" },
      ],
    },
  ],
  [
    "reaction-picker",
    { kind: "click", minFrames: 1, poster: 0, selector: "button" },
  ],
  [
    "pearl-press",
    { kind: "hover", minFrames: 1, poster: 0, selector: "button" },
  ],
  ["download-fold", { kind: "click", minFrames: 1, poster: 0, selector: "a" }],
  [
    "ambient-fader",
    { dx: -105, dy: 0, kind: "drag", poster: 0, selector: "input" },
  ],
  [
    "fanned-prints",
    {
      kind: "hover",
      minFrames: 1,
      poster: 0,
      selector: "button[aria-pressed]",
    },
  ],
  [
    "prism-reel",
    {
      dx: -176,
      dy: 0,
      kind: "drag",
      minFrames: 1,
      poster: 0,
      selector: "button[aria-pressed=true]",
    },
  ],
  [
    "flex-reel",
    {
      kind: "click",
      minFrames: 1,
      poster: 0,
      selector: "button[aria-pressed=true]",
    },
  ],
  [
    "print-stack",
    {
      kind: "click",
      minFrames: 1,
      poster: 0,
      role: "button",
      selector: "button[aria-expanded=false]:not([inert])",
    },
  ],
  [
    "focus-image",
    { kind: "click", minFrames: 1, poster: 0, selector: "button" },
  ],
  [
    "orbital-prints",
    { dx: 120, dy: 0, kind: "drag", poster: 0, selector: "button" },
  ],
  ["raster-swell", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["apricot-veil", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["iris-folds", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["peak-halo", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["ceramic-tide", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["bokeh-flight", { kind: "pointer", ms: 2800 }],
  ["drift-pool", { kind: "pointer", minFrames: 1, ms: 2100 }],
  [
    "sector-scan",
    {
      kind: "hover",
      minFrames: 13,
      ms: 4950,
      posterAtMs: 650,
      selector: "[data-sector-meter]",
      thenClicks: [
        { delay: 440, name: "Scan" },
        { delay: 2110, name: "Clear caches" },
      ],
    },
  ],
  [
    "cinder-card",
    {
      actionAt: 1480,
      hoverAt: { x: 210, y: 100 },
      kind: "hover",
      minFrames: 12,
      ms: 4250,
      posterAtMs: 1770,
      selector: "[data-cinder-surface]",
      thenClicks: [{ delay: 490, name: "Delete image" }],
    },
  ],
  [
    "dust-away",
    {
      ...click("Dissolve image"),
      minFrames: 10,
      ms: 3100,
      poster: 0,
      thenClicks: [
        { delay: 1710, name: "Options" },
        { delay: 240, name: "Restore image" },
      ],
    },
  ],
  [
    "meadow-type",
    { kind: "pointer", minFrames: 4, ms: 2100, selector: "canvas" },
  ],
  ["spin-bloom", { kind: "click", ms: 1800, poster: 0, selector: "button" }],
  [
    "cloth-drape",
    { dx: 68, dy: -40, kind: "drag", poster: 0, selector: "button" },
  ],
  [
    "preview-trail",
    { kind: "hover", minFrames: 1, ms: 1750, poster: 0, selector: "a" },
  ],
  [
    "spectrum-link",
    { kind: "hover", minFrames: 1, ms: 1250, poster: 0, selector: "a" },
  ],
  ["mercury-knot", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["jade-core", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["pulse-seed", { kind: "pointer", ms: 2800, requireWebgl: true }],
  [
    "latch-key",
    { ...click(/^Studio mute$/), minFrames: 1, ms: 2200, poster: 0 },
  ],
  ["rocker-switch", { ...click(/^Power$/), minFrames: 1, ms: 2200, poster: 0 }],
  [
    "mail-pocket",
    {
      ...click(/^Open letter$/),
      minFrames: 1,
      ms: 2200,
      poster: 0,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "folding-atlas",
    {
      ...click(/^Unfold map$/),
      minFrames: 1,
      ms: 2200,
      poster: 0,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "slide-vault",
    {
      ...click(/^Change slide$/),
      minFrames: 1,
      ms: 2200,
      poster: 0,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "shutter-print",
    {
      ...click(/^Flip print$/),
      minFrames: 1,
      ms: 2200,
      poster: 0,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "studio-dial",
    { dx: -104, dy: 0, kind: "drag", poster: 0, selector: "input[type=range]" },
  ],
  [
    "mixing-rail",
    { dx: -104, dy: 0, kind: "drag", poster: 0, selector: "input[type=range]" },
  ],
  [
    "crystal-loupe",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "rain-cursor",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "prism-cursor",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "focus-cursor",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "pixel-loupe",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "colour-window",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "reed-cursor",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "contact-cursor",
    {
      kind: "pointer",
      ms: 2750,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "survey-cursor",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  [
    "orbit-type-cursor",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  [
    "echo-rings",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  [
    "ink-invert-cursor",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  [
    "proof-cursor",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  [
    "loupe-caption",
    { kind: "pointer", ms: 2800, waitForImages: "[data-gallery-capture] img" },
  ],
  ["lagoon-floor", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["ion-tunnel", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["lunar-transit", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["silk-loom", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["radar-terrain", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["solar-blinds", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["pixel-delta", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["velvet-orbit", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["paper-fans", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["signal-dunes", { kind: "pointer", ms: 2800, requireWebgl: true }],
  ["mist-pines", { kind: "pointer", ms: 2800, requireWebgl: true }],
  [
    "glyph-bloom",
    {
      ...click(/^Glyph print$/),
      ms: 3100,
      requireWebgl: true,
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  ["ember-coast", { kind: "pointer", ms: 3100, requireWebgl: true }],
  [
    "ember-wave",
    {
      dragPath: [{ dx: 60, dy: 38, hold: 300 }],
      frameMs: 42,
      kind: "drag",
      minDelta: 0.001,
      ms: 3000,
      name: "Send a wave through the particles",
      requireWebgl: true,
      startX: 0.46,
      startY: 0.17,
    },
  ],
  ["chroma-vault", { kind: "pointer", ms: 3100, requireWebgl: true }],
  ["porcelain-hills", { kind: "pointer", ms: 3100, requireWebgl: true }],
  [
    "refracted-compare",
    {
      dx: -195,
      dy: 0,
      kind: "drag",
      poster: 0,
      requireWebgl: true,
      selector: 'input[aria-label="Reveal dunes"]',
      waitForImages: "[data-gallery-capture] img",
    },
  ],
  [
    "lenticular-print",
    { ...control("slider", /^Icebergs to sandstone$/, "End"), poster: 0 },
  ],
  ["paper-fan", { ...click(/^Fold prints$/), poster: 0 }],
  ["element-flow", { kind: "auto", minDelta: 0.003, requireWebgl: true }],
  ["tidal-gauge", { kind: "auto", minDelta: 0.003, requireWebgl: true }],
  ["alloy-surface", { ...sweep(/^Studio audio$/), minDelta: 0.008 }],
  ["window-light", { kind: "pointer", ms: 3600, requireWebgl: true }],
  ["liquid-cluster", { ...click(/^Spread droplets$/), poster: 0 }],
  ["motion-switch", { ...click(/^Next track$/), minDelta: 0.008 }],
  ["prism-beam", { kind: "auto", minDelta: 0.005 }],
  [
    "wave-shift",
    { ...click(/^Switch coastline$/), mode: "example", poster: 0 },
  ],
  [
    "agent-character",
    {
      kind: "click",
      ms: 4200,
      name: "Lila",
      role: "radio",
      thenClicks: [
        { delay: 750, name: "Misty", role: "radio" },
        { delay: 750, name: "Crumb", role: "radio" },
        { delay: 750, name: "SmoothUI", role: "radio" },
      ],
      zoom: 0.72,
    },
  ],
  ["ai-orb-face", { ...click(/^Play agent turn$/), ms: 3900, poster: 0 }],
  ["pagination", click(/^Go to next page$/)],
  ["button-copy", click(/^Copy install command$/i)],
  ["theme-toggle", click(/dark|switch|toggle|theme/i)],
  ["number-flow", click(/^Increase number$/)],
  [
    "morph-toggle",
    { kind: "click", minDelta: 0.01, minFrames: 1, role: "switch" },
  ],
  ["count-badge", click(/^Mark notifications as read$/i)],
  ["music-toggle", click(/^Play/i)],
  ["folder-reveal", { kind: "hover", name: /Invoices/i, role: "button" }],
  ["floating-navbar", click(/^Canyon$/i)],
  ["dot-morph-button", { kind: "hover", name: /Dot-Morph/i, role: "button" }],
  ["magnetic-button", sweep(/Get Started/i)],
  ["scramble-hover", hoverText("SmoothUI")],
  ["ai-prompt-input", { kind: "type", value: "Draft a release note" }],
  ["ai-context-meter", { kind: "auto", minDelta: 0.008, ms: 3100 }],
  ["ai-loader", { kind: "auto", minDelta: 0.008 }],
  ["siri-orb", { kind: "auto" }],
  ["motion-loader", { kind: "auto" }],
  ["content-skeleton", { kind: "auto" }],
  ["time-machine-stack", click(/^Older$/)],
  ["peelable-sticker", { kind: "drag", selector: "button[aria-pressed]" }],
  ["otp-slots", pressed("123456")],
  [
    "animated-stepper",
    { kind: "click", minDelta: 0.008, name: /Step 3: In transit/, role: "tab" },
  ],
  ["ai-suggestions", click(/^Swap the set$/)],
  ["ai-tool-call", { kind: "auto", minDelta: 0.008, ms: 3500 }],
  ["ai-reasoning", { kind: "auto", minDelta: 0.008, ms: 4400 }],
  ["float-input", { kind: "type", value: "alex@example.com" }],
  ["card-swipe-deck", click(/^Like$/)],
  ["animated-list", { kind: "auto", ms: 2900 }],
  ["ai-conversation", { kind: "auto", ms: 3100 }],
  ["ai-response", { kind: "auto", ms: 2800 }],
  ["ai-task-list", { kind: "auto", ms: 2800 }],
  [
    "country-picker",
    select('button[aria-haspopup="dialog"],button[aria-expanded="false"]'),
  ],
  [
    "hover-image-list",
    {
      kind: "hover",
      ms: 1750,
      selector: "li:first-child button",
      thenClick: {
        delay: 400,
        hover: true,
        selector: "li:nth-child(2) button",
      },
    },
  ],
  ["rich-popover", { kind: "hover", name: /^smoothui\.dev$/, role: "button" }],
  ["coverflow-carousel", click(/^Next slide$/)],
  ["unlock-face-id", click(/^Scan your face to unlock$/)],
  ["expandable-cards", { kind: "click", selector: "[data-card-id]" }],
  ["scrubber", { kind: "drag", selector: "[role=slider]" }],
  ["dock", { kind: "hover", selector: '[role="toolbar"] button:nth-child(2)' }],
  [
    "hover-expand",
    {
      kind: "hover",
      selector: '[aria-label="Expandable image panels"] button:nth-child(3)',
    },
  ],
  [
    "orbital-image-wheel",
    { kind: "hover", selector: '[aria-label="Orbital image wheel"] button' },
  ],
  ["app-download-stack", click(/^Expand app selection$/)],
  ["switchboard-card", { kind: "click", selector: "[data-variant] button" }],
  ["tilt-card", { kind: "drag", selector: "[data-tilt-depth]" }],
  ["image-metadata-preview", click(/^Open Metadata Preview$/)],
  ["page-preloader", { kind: "auto", ms: 3000 }],
  ["cursor-follow", { kind: "drag", selector: "[data-cursor-text]" }],
  ["ai-branch", click(/^Next branch$/)],
  ["ai-diff", click(/^Accept(?: changes)?$/i)],
  ["ai-artifact", select('[role="tab"][aria-selected="false"]')],
  ["swap-panel", click(/^Flip pay and receive tokens$/)],
  ["mac-terminal", click(/^Minimize terminal$/)],
  ["wallet-card", { kind: "click", selector: '[role="option"]:nth-child(2)' }],
  [
    "digit-roll",
    { ...click(/^Increase value$/), minDelta: 0.01, minFrames: 1 },
  ],
  ["duration-picker", control("spinbutton", undefined, "ArrowUp")],
  [
    "file-tree",
    {
      kind: "click",
      ms: 2650,
      selector:
        '[role="treeitem"][aria-label="components"] > [data-file-tree-row]',
      thenClick: {
        delay: 480,
        selector:
          '[role="treeitem"][aria-label="button.tsx"] > [data-file-tree-row]',
      },
    },
  ],
  [
    "expandable-navbar",
    {
      kind: "hover",
      ms: 2650,
      name: /^Product$/,
      role: "button",
      thenClick: { delay: 590, hover: true, name: "Resources" },
    },
  ],
  ["morph-icon", click(/^Toggle .* icon$/)],
  ["price-flow", click(/change|update|^next$/i)],
  ["ai-citation", { kind: "hover", role: "link" }],
  ["ai-sources", click(/sources|chunks/i)],
  ["phototab", select('[aria-label="Phototab Tabs"] button:nth-child(2)')],
  ["smooth-button", { kind: "hover", role: "button" }],
  ["toggle", click(/S/)],
  ["toggle-group", select('[aria-pressed="false"]')],
  ["toolbar", { kind: "hover", role: "button" }],
  ["checkbox", control("checkbox")],
  ["checkbox-group", control("checkbox")],
  ["combobox", control("combobox")],
  ["responsive-combobox", click(/^Show options for Time zone$/)],
  ["field", { kind: "type", value: "Alex" }],
  ["input", { kind: "type", value: "Alex" }],
  ["input-group", { kind: "type", value: "SmoothUI" }],
  ["number-field", control("spinbutton", undefined, "ArrowUp")],
  ["otp-field", pressed("476210")],
  ["radio-group", select('[role="radio"][aria-checked="false"]')],
  ["select", control("combobox")],
  ["slider", control("slider", undefined, "ArrowRight")],
  ["switch", control("switch")],
  ["textarea", { kind: "type", value: "Leave a short note." }],
  ["command", { kind: "type", value: "theme" }],
  ["context-menu", control("button", undefined, "Shift+F10")],
  ["dialog", click(/open|edit/i)],
  ["drawer", click(/open|show/i)],
  ["dropdown-menu", select('button[aria-haspopup="menu"]')],
  ["popover", select('button[aria-expanded="false"]')],
  ["preview-card", { kind: "hover", role: "link" }],
  ["toast", click(/show|notify/i)],
  ["tooltip", { kind: "hover", role: "button" }],
  ["accordion", select('button[aria-expanded="false"]')],
  ["collapsible", select('button[aria-expanded="false"]')],
  ["menubar", control("menuitem")],
  ["navigation-menu", { kind: "hover", role: "button" }],
  ["sidebar", click(/sidebar|toggle/i)],
  ["tabs", select('[role="tab"][aria-selected="false"]')],
  [
    "calendar",
    select('button[name="next-month"],button[aria-label*="next month" i]'),
  ],
  ["code-block", click(/copy/i)],
  ["skeleton", { kind: "auto", minDelta: 0.008 }],
  ["spinner", { kind: "auto", minDelta: 0.008 }],
  ["auth-form", { kind: "type", value: "ava@example.com" }],
  [
    "favicon-search",
    { kind: "type", selector: 'input[aria-label="Search"]', value: "motion" },
  ],
  ["form", { ...click(/^Submit$/), zoom: 0.8 }],
  ["pinned-list", control("option", undefined, "p")],
  ["image-generation-panel", { kind: "type", value: "A paper-cut landscape" }],
  ["glass-card", click(/^Next track$/)],
  ["squircle", control("slider", /^Smoothing$/, "ArrowRight")],
  ["video-modal", { kind: "click", role: "button" }],
  ["book", { kind: "hover", role: "button" }],
  [
    "exposure-slider",
    { kind: "drag", selector: '[role="slider"], input[type="range"]' },
  ],
  ["figma-comment", { kind: "click", role: "button" }],
  ["gooey-popover", { kind: "click", role: "button" }],
  [
    "interactive-image-selector",
    {
      kind: "click",
      ms: 3100,
      name: /^Select images$/i,
      thenClicks: [{ delay: 500, selector: "li button:first-child" }],
    },
  ],
  ["morph-surface", { kind: "click", role: "button" }],
  ["photo-stack", { kind: "drag", selector: "img" }],
  ["reviews-carousel", click(/next/i)],
  ["social-selector", { kind: "click", role: "button" }],
  ["user-account-avatar", click(/view order/i)],
  ["emoji-reaction", { kind: "click", role: "button" }],
  ["inline-testimonials", { kind: "click", role: "button" }],
  ["animated-file-upload", { kind: "file" }],
  ["ai-message", click(/copy|thumbs up|like/i)],
  ["tweet-card", { kind: "auto", ms: 3000 }],
  ["emboss-surface", { kind: "pointer", variant: "Interactive" }],
  ["pixel-brush-canvas", { kind: "drag", selector: "canvas" }],
  [
    "vector-editor-toolbar",
    { kind: "drag", selector: '[aria-label="Vector canvas"]' },
  ],
  [
    "power-off-slide",
    {
      dx: 182,
      dy: 0,
      kind: "drag",
      selector: 'button[aria-label="Power off"]',
    },
  ],
]);

for (const palette of [
  "base",
  "candy",
  "indigo",
  "blue",
  "red",
  "orange",
  "green",
]) {
  recipes.set(`theme-${palette}`, {
    ...click(/^Switch to dark mode$/),
    minFrames: 1,
    poster: 0,
  });
}

const timed = [
  "blur-out-up",
  "bottom-up-letters",
  "depth-parallax-words",
  "fade-through",
  "focus-blur-resolve",
  "gravity-letters",
  "line-by-line-slide",
  "mask-reveal-up",
  "micro-scale-fade",
  "per-character-rise",
  "per-word-crossfade",
  "perspective-text-3d",
  "reveal-text",
  "rolling-text",
  "scale-down-fade",
  "shared-axis-x",
  "shared-axis-y",
  "shared-axis-z",
  "shimmer-sweep",
  "shine-text",
  "short-slide-down",
  "short-slide-right",
  "soft-blur-in",
  "spring-scale-in",
  "stagger-from-center",
  "stagger-from-edges",
  "text-morph",
  "top-down-letters",
  "typewriter-text",
  "wave-text",
  "border-beam",
  "grid-loader",
  "infinite-slider",
  "aurora-curtain",
  "liquid-metal",
  "pixel-flow-field",
  "motion-loader",
];

const transitions = [
  "aperture-blur-transition",
  "chroma-blur-transition",
  "organic-merge-transition",
  "prism-sweep-transition",
  "radial-circles-transition",
  "sdf-blob-transition",
  "sdf-circle-transition",
  "shader-reveal-circle-transition",
  "shader-reveal-luma-transition",
  "shader-reveal-noise-transition",
  "shader-reveal-planetary-transition",
  "shader-reveal-push-transition",
  "shader-reveal-stripes-transition",
  "shader-reveal-transition",
  "shader-reveal-wipe-transition",
  "shader-reveal-zoom-transition",
  "warped-circle-transition",
];

for (const slug of timed) {
  recipes.set(slug, { kind: "auto" });
}
for (const slug of transitions) {
  recipes.set(slug, { kind: "auto", ms: 2900, poster: 0 });
}

for (const slug of [
  "cursor-image-trail",
  "magnetic-field",
  "fluid-hover-highlight",
  "glow-hover-card",
  "progressive-blur",
  "holographic-foil",
  "cursor-follow",
  "gooey-filter",
  "agent-avatar",
  "clip-corners-button",
  "ascii-render",
  "drawing-cursor",
  "svg-clip-mask",
  "dither-image",
  "animated-avatar-group",
  "product-card",
  "apple-invites",
  "job-listing-component",
  "social-hover-card",
]) {
  recipes.set(slug, { kind: "pointer" });
}

for (const slug of [
  "kinetic-type-scroll",
  "scroll-reveal-paragraph",
  "parallax-layers",
  "scroll-image-reveal",
  "scroll-progress",
  "svg-draw-on-scroll",
  "scrollable-card-stack",
  "scroll-area",
]) {
  recipes.set(slug, { kind: "scroll" });
}

for (const slug of [
  "orb",
  "gravity-stars",
  "video-ambient",
  "arcade-pixel",
  "animated-tags",
  "github-stars-animation",
  "breakpoint-indicator",
  "kinetic-center-build",
  "shader-tint",
  "ransom-note",
]) {
  recipes.set(slug, { kind: "auto", ms: 2700 });
}

const decisive = (step) => ({
  minDelta: 0.014,
  minFrames: 1,
  poster: 0,
  ...step,
});
for (const [slug, step] of [
  ["toggle", click(/^Bold$/)],
  [
    "input",
    { kind: "type", selector: 'input[type="search"]', value: "SmoothUI" },
  ],
  ["number-field", click(/^Increment$/)],
  ["alert", click(/^Sync project$/)],
  [
    "command",
    { kind: "type", selector: 'input[role="combobox"]', value: "calendar" },
  ],
  [
    "context-menu",
    {
      kind: "rightClick",
      selector:
        '[data-slot="context-menu-trigger"],[data-context-menu-trigger], [data-probe-context]',
    },
  ],
  ["badge", click(/^Publish release$/)],
  [
    "empty",
    {
      kind: "type",
      selector: 'input[aria-label="Search projects"]',
      value: "Archived",
    },
  ],
  ["kbd", click(/^Open search/i)],
  ["meter", click(/^Add files$/)],
  ["separator", click(/^Switch layout$/)],
  ["pinned-list", click(/^Pin Design tokens/i)],
  [
    "dock",
    {
      kind: "hover",
      ms: 2900,
      name: /Photos/,
      role: "button",
      thenClicks: [
        { delay: 400, hover: true, name: "Contacts" },
        {
          delay: 330,
          hover: true,
          position: { x: 8, y: 8 },
          selector: "[data-gallery-capture]",
        },
      ],
    },
  ],
  [
    "vector-editor-toolbar",
    { kind: "draw", name: "Pen", selector: '[aria-label="Vector canvas"]' },
  ],
  ["animated-tags", click(/^Add react$/i)],
  ["gooey-popover", click(/^Share link$/)],
  ["social-selector", click(/^Select Bluesky platform$/)],
  [
    "user-account-avatar",
    { kind: "click", selector: 'button[aria-expanded="false"]' },
  ],
  ["wallet-card", select('[role="option"]:has-text("Savings")')],
]) {
  recipes.set(slug, decisive(step));
}
for (const slug of [
  "header-5",
  "footer-4",
  "logo-cloud-1",
  "logo-cloud-4",
  "cta-1",
  "cta-2",
]) {
  recipes.set(`block-${slug}`, {
    kind: "reflow",
    minFrames: 1,
    ms: 2900,
    poster: 0,
    variant: "responsive",
  });
}

for (const [slug, step] of [
  ["gravity-letters", { kind: "hoverText", name: "Gravity Letters" }],
  ["perspective-text-3d", { kind: "pointer" }],
  ["text-morph", select('button[aria-pressed="false"]')],
  ["orbit", { kind: "auto", ms: 3200 }],
  ["orbital-image-wheel", { kind: "auto", ms: 3400 }],
  ["liquid-metal", { kind: "auto", ms: 3300, zoom: 0.82 }],
  ["shader-tint", { kind: "auto", ms: 3300 }],
  [
    "squircle",
    {
      dx: 66,
      dy: 0,
      kind: "drag",
      selector: 'input[type="range"],[role="slider"]',
      variant: "Smoothing",
    },
  ],
  [
    "exposure-slider",
    { dx: 105, dy: 0, kind: "drag", selector: ".cursor-grab" },
  ],
  ["figma-comment", select(".cursor-pointer")],
  ["github-stars-animation", { kind: "auto", ms: 3900 }],
  [
    "rich-popover",
    { kind: "focus", ms: 2900, name: /smoothui\.dev/i, role: "button" },
  ],
  ["mac-terminal", { kind: "auto", ms: 4100 }],
  [
    "social-hover-card",
    { kind: "focus", ms: 3000, selector: '[aria-haspopup="dialog"]' },
  ],
  [
    "wallet-card",
    { key: "ArrowRight", kind: "key", selector: '[role="option"]' },
  ],
  [
    "apple-invites",
    {
      kind: "auto",
      ms: 3300,
      poster: 0,
      waitForImages: '[data-gallery-capture] img[width="400"]',
    },
  ],
  ["book", { kind: "hoverText", name: "The art of smooth interfaces" }],
  [
    "job-listing-component",
    { ...click(/Senior Frontend Engineer/), zoom: 0.8 },
  ],
  ["animated-avatar-group", { kind: "hover", selector: '[role="group"]' }],
  ["product-card", { ...click(/Add Ivory runner to wishlist/), zoom: 0.82 }],
  ["ascii-render", { kind: "scroll", ms: 2600 }],
  ["progressive-blur", { kind: "scroll", ms: 2850 }],
]) {
  recipes.set(slug, decisive(step));
}

recipes.set(
  "emboss-surface",
  decisive({ kind: "pointer", selector: "h2", variant: "Interactive" }),
);
recipes.set("animated-file-upload", decisive({ kind: "file", ms: 3100 }));
recipes.set(
  "tweet-card",
  decisive({ kind: "auto", ms: 4400, poster: 1, zoom: 0.8 }),
);
recipes.set(
  "switchboard-card",
  decisive({ kind: "auto", ms: 3300, zoom: 0.78 }),
);

recipes.set("emboss-surface", decisive(click(/^Reverse relief$/)));
recipes.set("squircle", decisive(click(/^Smooth corners$/)));
recipes.set("liquid-metal", { kind: "pointer", ms: 2600, requireWebgl: true });
recipes.set("dither-image", {
  dx: -185,
  dy: 0,
  kind: "drag",
  poster: 0,
  requireWebgl: true,
  selector: 'input[aria-label="Dither coverage"]',
});
recipes.set("gravity-stars", { kind: "pointer", ms: 4200, requireWebgl: true });
recipes.set(
  "gravity-letters",
  decisive({ kind: "focus", selector: '[tabindex="0"]' }),
);
recipes.set("breakpoint-indicator", {
  kind: "reflow",
  minFrames: 1,
  ms: 2900,
  poster: 0,
  reflowFrom: 768,
  variant: "responsive",
});
recipes.set("ascii-render", {
  ...click(/^ASCII$/),
  ms: 3100,
  poster: 0,
  requireWebgl: true,
  waitForImages: 'img[src*="emerald-forest.webp"]',
});
recipes.set(
  "context-menu",
  decisive({
    kind: "rightClick",
    selector: 'button:has-text("Release notes.md")',
  }),
);
recipes.set("rich-popover", decisive({ ...click(/smoothui\.dev/i), ms: 3000 }));
recipes.set(
  "orbital-image-wheel",
  decisive({ kind: "auto", ms: 3200, zoom: 0.78 }),
);
recipes.set("aurora-curtain", {
  kind: "auto",
  ms: 4400,
  requireWebgl: true,
});
recipes.set("clip-corners-button", click(/^Select frame$/i));
recipes.set("content-skeleton", { kind: "auto", ms: 2450, poster: 0 });
recipes.set("emoji-reaction", decisive(click(/^Love\b/i)));
recipes.set("dynamic-island", {
  ...click(/^Now playing$/),
  mode: "stage",
  ms: 2800,
});
recipes.set(
  "tilt-card",
  decisive({
    kind: "pointer",
    mode: "example",
    selector: "[data-tilt-depth]",
    waitForImages: "[data-gallery-capture] img",
  }),
);
recipes.set("photo-stack", {
  dragPath: [
    { dx: 71, dy: 0, hold: 240 },
    { dx: 122, dy: 0, hold: 180 },
  ],
  kind: "drag",
  mode: "example",
  ms: 3100,
  selector: "[data-photo-stack-control]",
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("scroll-image-reveal", {
  kind: "scroll",
  mode: "example",
  ms: 3000,
  scrollStep: 23,
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("toggle", {
  ...decisive(click(/^Italic$/)),
  minDelta: 0.004,
});
recipes.set(
  "toolbar",
  decisive({ key: "ArrowRight", kind: "key", name: /^Bold$/, role: "button" }),
);
recipes.set("text-morph", { kind: "auto", ms: 3300, poster: 0 });
recipes.set("shine-text", {
  kind: "auto",
  minDelta: 0.0015,
  minFrames: 4,
  ms: 3000,
});
recipes.set("infinite-slider", { kind: "auto", ms: 3000, poster: 0 });
recipes.set("page-preloader", { kind: "auto", ms: 3300 });
recipes.set(
  "parallax-layers",
  decisive({
    kind: "scroll",
    mode: "example",
    ms: 2800,
    scrollStep: 36,
    selector: '[aria-label="Layered landscape"]',
  }),
);
recipes.set("progressive-blur", {
  kind: "scroll",
  minDelta: 0.001,
  mode: "example",
  ms: 2800,
  scrollStep: 72,
});
recipes.set("shader-tint", decisive({ ...click(/^Sparkbites$/), ms: 3000 }));
recipes.set(
  "time-machine-stack",
  decisive({ key: "ArrowDown", kind: "key", selector: '[role="listbox"]' }),
);
recipes.set("image-generation-panel", { kind: "auto", ms: 4450 });
recipes.set("svg-clip-mask", { kind: "auto", ms: 2900 });
recipes.set(
  "kinetic-type-scroll",
  decisive({ kind: "scroll", ms: 3000, scrollStep: 26 }),
);

recipes.set("flex-reel", {
  dragPath: [
    { dx: -85, dy: 0, hold: 220 },
    { dx: -175, dy: 0, hold: 330 },
    { dx: -127, dy: 0, hold: 170 },
  ],
  kind: "drag",
  minDelta: 0.001,
  ms: 3100,
  selector: "[data-flex-reel-card][aria-pressed=true]",
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("crystal-loupe", {
  kind: "pointer",
  minDelta: 0.001,
  ms: 3600,
  pointerPath: [
    [100, 18],
    [260, 74],
    [375, 190],
    [260, 300],
    [90, 332],
    [190, -45],
  ],
  requireWebgl: true,
  selector: "[data-gallery-capture] img",
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("sector-scan", {
  kind: "pointer",
  minDelta: 0.001,
  ms: 4600,
  pointerPath: [
    [72, 180],
    [140, 180],
    [225, 180],
    [292, 180],
    [348, 180],
    [72, 180],
  ],
  pointerPause: 240,
  selector: "[data-liquid-meter]",
  thenClicks: [{ delay: 280, name: "Clear caches" }],
});
recipes.set("toast-fold-stack", {
  kind: "hover",
  minDelta: 0.001,
  ms: 4600,
  selector: "[data-toast-peek]",
  thenClicks: [
    { delay: 750, name: "Bring Review requested to front" },
    { delay: 500, hover: true, name: "Bring Archive complete to front" },
    { delay: 650, name: "Bring Archive complete to front" },
    { delay: 580, name: "Dismiss Archive complete" },
  ],
});
recipes.set("island-ruler", {
  kind: "click",
  minDelta: 0.001,
  ms: 3850,
  name: "Open timer ruler",
  thenClicks: [
    {
      delay: 600,
      dragPath: [
        { dx: -72, dy: 0, hold: 210 },
        { dx: -152, dy: 0, hold: 260 },
      ],
      name: "Timer duration",
      role: "slider",
    },
    { delay: 480, name: "Start timer" },
  ],
});
recipes.set("genie-popover", {
  kind: "click",
  minDelta: 0.001,
  ms: 3600,
  name: "Folder actions",
  thenClicks: [
    { delay: 900, key: "Escape" },
    { delay: 600, name: "Folder actions" },
  ],
});
recipes.set("dimension-frame", {
  dragPath: [
    { dx: 32, dy: 21, hold: 280 },
    { dx: 65, dy: 35, hold: 260 },
    { dx: 54, dy: 26, hold: 170 },
  ],
  kind: "drag",
  minDelta: 0.001,
  ms: 4300,
  name: "Resize bottom right",
  thenClicks: [
    { delay: 500, selector: "[data-frame-dimension=width]" },
    { delay: 180, fill: "198", name: "Frame width", role: "textbox" },
    { delay: 240, key: "Enter" },
  ],
});
recipes.set("pin-gallery", {
  kind: "pointer",
  minDelta: 0.001,
  ms: 3750,
  pointerPath: [
    [62, 158],
    [154, 158],
    [240, 158],
    [319, 158],
    [408, 158],
    [420, 16],
  ],
  pointerPause: 370,
  selector: "[data-pin-gallery]",
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("ascii-wake", {
  kind: "pointer",
  minDelta: 0.001,
  ms: 3750,
  pointerPath: [
    [62, 120],
    [100, 91],
    [155, 80],
    [216, 77],
    [312, 99],
    [385, 155],
    [366, 229],
    [286, 289],
    [163, 284],
    [83, 233],
    [104, 173],
    [200, 137],
    [290, 170],
    [340, 212],
  ],
  pointerPause: 45,
  selector: "[data-ascii-wake]",
});
recipes.set("tracking-stub", {
  dragPath: [
    { dx: -36, dy: -35, hold: 245 },
    { dx: -151, dy: -162, hold: 140 },
  ],
  frameMs: 42,
  kind: "drag",
  minDelta: 0.001,
  ms: 3900,
  selector: '[aria-label="Peel off the tracking stub"]',
});

recipes.set("parcel-stack", {
  frameMs: 42,
  kind: "pointer",
  minDelta: 0.003,
  ms: 3100,
  requireWebgl: true,
  selector: '[data-parcel-stack="physics"] canvas',
});
recipes.set("pendulum-badge", {
  dragPath: [
    { dx: -52, dy: -57, hold: 280 },
    { dx: 98, dy: -31, hold: 210 },
    { dx: 3, dy: 110, hold: 550 },
  ],
  kind: "drag",
  minDelta: 0.001,
  ms: 5100,
  requireWebgl: true,
  selector: "[data-renderer='rapier-webgl'] [data-pendulum-card]",
});

recipes.set("split-activity", {
  kind: "click",
  minDelta: 0.001,
  ms: 3500,
  name: "Start review",
  thenClicks: [
    { delay: 650, name: "Review handoff" },
    { delay: 1350, name: "All done" },
  ],
});
recipes.set("print-drum", {
  dragPath: [
    { dx: -90, dy: 0, hold: 175 },
    { dx: 100, dy: 0, hold: 240 },
    { dx: 134, dy: 0, hold: 90 },
  ],
  kind: "drag",
  minDelta: 0.001,
  ms: 3900,
  requireWebgl: true,
  selector: "[data-drum-renderer='webgl']",
});
recipes.set("lens-archive", {
  kind: "scroll",
  minDelta: 0.001,
  ms: 4100,
  scrollStep: 114,
  selector: "[aria-label='Scroll the print archive']",
});
recipes.set("stream-funnel", {
  kind: "click",
  minDelta: 0.001,
  ms: 4100,
  name: "Physio",
  thenClicks: [
    { delay: 790, name: "Rehab" },
    { delay: 790, name: "Day ward" },
  ],
});

recipes.set("coverflow-carousel", {
  dragPath: [
    { dx: -74, dy: 0, hold: 190 },
    { dx: -126, dy: 0, hold: 120 },
  ],
  kind: "drag",
  minDelta: 0.001,
  mode: "example",
  ms: 3100,
  selector: "[data-coverflow-drag]",
  waitForImages: "[data-gallery-capture] img",
});
recipes.set("video-ambient", {
  kind: "auto",
  minDelta: 0.001,
  mode: "example",
  ms: 4300,
});

// Charts: the pointer sweeps the plot so the crosshair and tooltip move.
for (const slug of [
  "area-chart",
  "bar-chart",
  "box-plot-chart",
  "candlestick-chart",
  "chart",
  "chart-dither-pattern",
  "choropleth-chart",
  "composed-chart",
  "funnel-chart",
  "gantt-chart",
  "gauge",
  "heatmap-chart",
  "line-chart",
  "live-line-chart",
  "particle-line",
  "pie-chart",
  "profit-loss-line",
  "radar-chart",
  "radial-chart",
  "ring-chart",
  "sankey-chart",
  "scatter-chart",
  "sparkline",
  "sunburst-chart",
  "waterfall-chart",
]) {
  recipes.set(slug, { kind: "pointer", ms: 2800, selector: "svg" });
}
// Heavier scenes take longer per screenshot; a longer window keeps enough frames.
for (const slug of ["area-chart", "chart", "choropleth-chart"]) {
  recipes.set(slug, { kind: "pointer", ms: 4600, selector: "svg" });
}
recipes.set("chart-shader-reveal", { kind: "pointer", ms: 4600 });
recipes.set("blood-splatter", {
  kind: "click",
  minFrames: 2,
  ms: 3000,
  selector: "figure",
});
recipes.set("blood-hold-button", {
  dragPath: [{ dx: 0, dy: 0, hold: 1450 }],
  kind: "drag",
  ms: 3800,
  name: "Hold to delete",
  role: "button",
});
recipes.set("blood-progress", { kind: "auto", ms: 6400 });
recipes.set("blood-field", {
  kind: "click",
  minFrames: 2,
  ms: 3000,
  name: "Subscribe",
  role: "button",
});
recipes.set("blood-transition", { kind: "auto", posterAtMs: 1850 });
recipes.set("blood-flow", { kind: "auto", ms: 6800, requireWebgl: true });
recipes.set("blood-type", { kind: "auto", ms: 6400, requireWebgl: true });
