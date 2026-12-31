export interface ChangelogEntry {
  date: string;
  description: string;
  href: string;
  id: string;
  title: string;
  version: string;
}

const NUMERIC_VERSION = /^\d/;

export const formatChangelogVersion = (version: string) =>
  NUMERIC_VERSION.test(version) ? `v${version}` : version;

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "Dec 31, 2026",
    description:
      "Every catalogue lists the latest additions first, with a filter for what is new.",
    href: "/docs/guides/changelog#newest-first",
    id: "newest-first",
    title: "Newest first",
    version: "December 2026",
  },
  {
    date: "Dec 30, 2026",
    description:
      "Components now install only the shared files they use, instead of the whole lib folder.",
    href: "/docs/guides/changelog#lighter-installs",
    id: "lighter-installs",
    title: "Lighter installs",
    version: "December 2026",
  },
  {
    date: "Dec 30, 2026",
    description:
      "A soft gummy character for every AI agent, picked from its name, with four states and a picker for forms.",
    href: "/docs/guides/changelog#agent-characters",
    id: "agent-characters",
    title: "Agent characters",
    version: "December 2026",
  },
  {
    date: "Dec 30, 2026",
    description:
      "Meet the maker of SmoothUI, find every blog post, and see an up-to-date list of other projects in the footer.",
    href: "/docs/guides/changelog#author-page-and-project-links",
    id: "author-page-and-project-links",
    title: "Author page and project links",
    version: "December 2026",
  },
  {
    date: "Dec 29, 2026",
    description:
      "Two new templates, a magazine's pitch desk and a repair shop's front desk, plus fixes to the chat and dashboard templates.",
    href: "/docs/guides/changelog#pitches-and-workshop-templates",
    id: "pitches-and-workshop-templates",
    title: "Pitches and Workshop templates",
    version: "December 2026",
  },
  {
    date: "Dec 28, 2026",
    description:
      "Seven components with one particle fluid: splatter, flow, lettering, a hold button, progress, a form field, and a view transition.",
    href: "/docs/guides/changelog#blood-collection",
    id: "blood-collection",
    title: "Blood collection",
    version: "December 2026",
  },
  {
    date: "Dec 21, 2026",
    description:
      "Meter, GitHub Stars Animation, Social Hover Card, and Duration Picker keep the same formatted text on the server and in the browser.",
    href: "/docs/guides/changelog#stable-locale-formatting",
    id: "stable-locale-formatting",
    title: "Stable locale formatting",
    version: "December 2026",
  },
  {
    date: "Dec 21, 2026",
    description:
      "Try 20 additional interactive components, including liquid navigation, draggable controls and animated data visualizations.",
    href: "/docs/guides/changelog#recovered-interaction-collection",
    id: "recovered-interaction-collection",
    title: "Recovered interaction collection",
    version: "December 2026",
  },
  {
    date: "Dec 19, 2026",
    description:
      "A dashboard template and a composable Charts section with cartesian, comparison, flow, and map families.",
    href: "/docs/guides/changelog#dashboard-template-and-charts",
    id: "dashboard-template-and-charts",
    title: "Dashboard template and Charts",
    version: "December 2026",
  },
  {
    date: "Dec 19, 2026",
    description:
      "Preview and download interface sounds, save favorites, and choose one opt-in collection for the site and its demos.",
    href: "/docs/guides/changelog#smoothui-sounds",
    id: "smoothui-sounds",
    title: "SmoothUI Sounds",
    version: "December 2026",
  },
  {
    date: "Dec 18, 2026",
    description:
      "Ember Wave, Dot Current, and Fold Tunnel add a particle beam, a cursor-lit dot field, and a hinged WebGL gallery.",
    href: "/docs/guides/changelog#ember-wave-and-new-catalogue-previews",
    id: "ember-wave-and-new-catalogue-previews",
    title: "Ember Wave and new catalogue previews",
    version: "December 2026",
  },
  {
    date: "Dec 18, 2026",
    description:
      "Search and the changelog share the floating docs style. Community requests and projects move to GitHub Discussions.",
    href: "/docs/guides/changelog#documentation-search-and-updates",
    id: "documentation-search-and-updates",
    title: "Documentation search and updates",
    version: "December 2026",
  },
  {
    date: "Dec 16, 2026",
    description:
      "Open a hinged passport with a prismatic edge, boarding pass, and interactive stamps.",
    href: "/docs/guides/changelog#field-passport",
    id: "field-passport",
    title: "Field Passport",
    version: "December 2026",
  },
  {
    date: "Dec 16, 2026",
    description:
      "Click or drag a word across a headline and send a ripple through its destination.",
    href: "/docs/guides/changelog#word-relay",
    id: "word-relay",
    title: "Word Relay",
    version: "December 2026",
  },
  {
    date: "Dec 16, 2026",
    description:
      "Sweep a laser across a barcode and flash the registration corners on click or tap.",
    href: "/docs/guides/changelog#barcode-scan",
    id: "barcode-scan",
    title: "Barcode Scan",
    version: "December 2026",
  },
  {
    date: "Dec 16, 2026",
    description:
      "Turn a headline with the new Detent Dial Orbit variant. The needle follows your drag one-to-one.",
    href: "/docs/guides/changelog#detent-dial-orbit",
    id: "detent-dial-orbit",
    title: "Detent Dial Orbit",
    version: "December 2026",
  },
  {
    date: "Dec 16, 2026",
    description:
      "Peel a paper tracking stub along its perforation to reveal a message.",
    href: "/docs/guides/changelog#tracking-stub",
    id: "tracking-stub",
    title: "Tracking Stub",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Keep water, fire, earth, and air visible without WebGL and open token details on the first tap.",
    href: "/docs/guides/changelog#element-materials-and-token-details",
    id: "element-materials-and-token-details",
    title: "Element materials and token details",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Explore contribution dates by keyboard or touch, use the vector editor on mobile, and preview four materials without WebGL.",
    href: "/docs/guides/changelog#preview-controls-and-webgl-fallbacks",
    id: "preview-controls-and-webgl-fallbacks",
    title: "Preview controls and WebGL fallbacks",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Open 43 previews with a stable first render and their original animations when motion is enabled.",
    href: "/docs/guides/changelog#stable-first-renders-with-reduced-motion",
    id: "stable-first-renders-with-reduced-motion",
    title: "Stable first renders with reduced motion",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Use the image wheel and arcade scoreboard on mobile, and preview ten components with steadier first renders.",
    href: "/docs/guides/changelog#responsive-previews-and-reduced-motion",
    id: "responsive-previews-and-reduced-motion",
    title: "Responsive previews and reduced motion",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Try a more visible liquid popover, a brighter slide-to-power-off sweep, and steadier keyboard focus.",
    href: "/docs/guides/changelog#interface-motion-and-focus",
    id: "interface-motion-and-focus",
    title: "Interface motion and focus",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Push a 3D stack of parcels with customizable stickers and an animated SmoothUI stamp.",
    href: "/docs/guides/changelog#parcel-stack",
    id: "parcel-stack",
    title: "Parcel Stack",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Keep focus through validation, choose countries with SVG flags, and try a tighter touch combobox.",
    href: "/docs/guides/changelog#sign-in-and-form-interactions",
    id: "sign-in-and-form-interactions",
    title: "Sign-in and form interactions",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Try a native floating input, flexible one-time codes, and clearer file selection feedback.",
    href: "/docs/guides/changelog#form-input-and-file-selection",
    id: "form-input-and-file-selection",
    title: "Form input and file selection",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Try keyboard-friendly navigation panels, steadier dock labels, and a refreshed file browser.",
    href: "/docs/guides/changelog#navigation-and-file-browsing",
    id: "navigation-and-file-browsing",
    title: "Navigation and file browsing",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Try a keyboard-friendly stepper, clearer feedback, and refreshed loading and responsive indicators.",
    href: "/docs/guides/changelog#progress-and-feedback",
    id: "progress-and-feedback",
    title: "Progress and feedback",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Explore steadier photo previews, keyboard-friendly galleries, and a way to restore removed photos.",
    href: "/docs/guides/changelog#image-galleries-and-previews",
    id: "image-galleries-and-previews",
    title: "Image galleries and previews",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Try keyboard-friendly controls, clearer copy feedback, and four refreshed text effects.",
    href: "/docs/guides/changelog#refined-controls-and-kinetic-type",
    id: "refined-controls-and-kinetic-type",
    title: "Refined controls and kinetic type",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Explore smoother pointer effects, clearer reading progress, and refreshed feed and loader demos.",
    href: "/docs/guides/changelog#pointer-effects-and-live-previews",
    id: "pointer-effects-and-live-previews",
    title: "Pointer effects and live previews",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Explore three photographic parallax planes, scroll-aware blur, and smoother image and motion effects.",
    href: "/docs/guides/changelog#refined-motion-and-image-effects",
    id: "refined-motion-and-image-effects",
    title: "Refined motion and image effects",
    version: "December 2026",
  },
  {
    date: "Dec 15, 2026",
    description:
      "Tension a 3D lanyard, resize a frame, flip hanging prints, and explore new effects and control variants.",
    href: "/docs/guides/changelog#tactile-effects-and-controls",
    id: "tactile-effects-and-controls",
    title: "Tactile effects and controls",
    version: "December 2026",
  },
  {
    date: "Dec 14, 2026",
    description:
      "Gel Type lettering and the interaction studies from the December catalogue batches.",
    href: "/docs/guides/changelog#interaction-studies-and-gel-type",
    id: "interaction-studies-and-gel-type",
    title: "Interaction studies and Gel Type",
    version: "December 2026",
  },
  {
    date: "Dec 14, 2026",
    description:
      "Swipe through weeks of activity or preview a pair of seats in a 3D cinema.",
    href: "/docs/guides/changelog#week-rail-and-seat-sightline",
    id: "week-rail-and-seat-sightline",
    title: "Week Rail and Seat Sightline",
    version: "December 2026",
  },
  {
    date: "Dec 13, 2026",
    description:
      "Scan and clear simulated storage, reveal images through an aurora, or use the standalone Dust Away dissolve.",
    href: "/docs/guides/changelog#sector-scan-and-image-dissolves",
    id: "sector-scan-cinder-card-and-dust-away",
    title: "Sector Scan, Cinder Card, and Dust Away",
    version: "December 2026",
  },
  {
    date: "Dec 13, 2026",
    description:
      "Grow interactive grass lettering, follow catalogue changes across releases, and open the props reference only when needed.",
    href: "/docs/guides/changelog#meadow-type-and-a-quieter-catalogue",
    id: "meadow-type-and-catalogue",
    title: "Meadow Type and a quieter catalogue",
    version: "December 2026",
  },
  {
    date: "Dec 12, 2026",
    description:
      "Choose animated shadcn components by task and learn how to connect microphone input and playback to Siri Orb.",
    href: "/docs/guides/changelog#animation-recipes-and-siri-orb",
    id: "animation-recipes-and-siri-orb",
    title: "Animation recipes and Siri Orb",
    version: "December 2026",
  },
  {
    date: "Dec 8, 2026",
    description:
      "Keyboard focus is now visible on 6 components, disabled buttons show a not-allowed cursor, and Spotlight Hero no longer overflows narrow screens.",
    href: "/docs/guides/changelog#keyboard-focus-and-interaction-fixes",
    id: "keyboard-focus-and-interaction-fixes",
    title: "Keyboard focus and interaction fixes",
    version: "December 2026",
  },
  {
    date: "Dec 6, 2026",
    description:
      "Choose Vercel UI SDK from the installer without changing existing Base UI and Radix installs. Install Responsive Combobox from the UI SDK registry with shadcn.",
    href: "/docs/guides/changelog#ui-sdk-edition",
    id: "ui-sdk-edition",
    title: "Vercel UI SDK edition",
    version: "December 2026",
  },
  {
    date: "Dec 3, 2026",
    description:
      "An installable AI approval flow, a CSS and Motion comparison, and new Progress and OTP demos.",
    href: "/docs/guides/changelog#approval-recipes-and-animation-examples",
    id: "approval-and-animation-examples",
    title: "Approval recipes and animation examples",
    version: "Dec 2026",
  },
  {
    date: "Nov 30, 2026",
    description:
      "On-demand clips across five catalogs, sharper responsive previews, and a shared Dynamic Island tour.",
    href: "/docs/guides/changelog#motion-previews-across-the-catalog",
    id: "motion-previews",
    title: "Motion previews across the catalog",
    version: "Nov 2026",
  },
  {
    date: "Nov 28, 2026",
    description:
      "Shared docs controls and navigation, refreshed orb demos, and three new Experiments.",
    href: "/docs/guides/changelog#refreshed-docs-and-interactive-demos",
    id: "docs-and-interactive-demos",
    title: "Refreshed docs and interactive demos",
    version: "Nov 2026",
  },
  {
    date: "Nov 27, 2026",
    description:
      "Allo across the site, a simpler hero, and a responsive mascot. The installable registry stayed the same.",
    href: "/docs/guides/changelog#allo-and-the-refreshed-landing",
    id: "allo-and-the-refreshed-landing",
    title: "Allo and the refreshed landing",
    version: "Nov 2026",
  },
  {
    date: "Nov 24, 2026",
    description:
      "Restored full-width block browsing, animated site link previews, and clearer landing pages for legacy animation links.",
    href: "/docs/guides/changelog#docs-discovery-and-link-previews",
    id: "docs-discovery-and-link-previews",
    title: "Docs discovery and link previews",
    version: "Nov 2026",
  },
  {
    date: "Nov 10, 2026",
    description:
      "Consistent floating surfaces in both themes, new warning and info toast variants, and more live demos on the landing.",
    href: "/docs/guides/changelog#floating-surfaces-and-toast-states",
    id: "floating-surfaces-and-toast-states",
    title: "Floating surfaces and toast states",
    version: "Nov 2026",
  },
  {
    date: "Nov 8, 2026",
    description:
      "More consistent tokens, better keyboard focus, and form controls that work more reliably on touch.",
    href: "/docs/guides/changelog#design-system-and-accessibility-audit",
    id: "design-system-and-accessibility-audit",
    title: "Design system and accessibility audit",
    version: "Nov 2026",
  },
  {
    date: "Oct 16, 2026",
    description:
      "Fixed mobile landing overflow, made Radix registry items self-contained, and restored FAQ accordion behavior.",
    href: "/docs/guides/changelog#mobile-layout-and-radix-installs",
    id: "mobile-layout-and-radix-installs",
    title: "Mobile layout and Radix installs",
    version: "Oct 2026",
  },
  {
    date: "Oct 14, 2026",
    description:
      "Registry and docs URLs for renamed packages. Old /r/{name}.json names still resolve. The CLI package is unchanged.",
    href: "/docs/guides/changelog#400",
    id: "4.0.0",
    title: "Registry rename",
    version: "4.0.0",
  },
  {
    date: "Sep 19, 2026",
    description:
      "67 additional components, an interactive landing and Playground, a 95-asset media library, topic-specific blog covers, accessibility and security dependency fixes, usable reduced-motion stack pagination, and more compact install controls.",
    href: "/docs/guides/changelog#380",
    id: "3.8.0",
    title: "Expanded Library, Live Demos & Original Media",
    version: "3.8.0",
  },
  {
    date: "Jul 31, 2026",
    description:
      "Twenty AI components and the first template, installable in one command. Component pages pin the preview beside the docs; block and template pages were rebuilt around what you actually came to do.",
    href: "/docs/guides/changelog#360",
    id: "3.6.0",
    title: "AI Components, Templates & Rebuilt Docs",
    version: "3.6.0",
  },
  {
    date: "Jun 11, 2026",
    description:
      "New Theme Studio with live previews for all 70 demos. Six installable registry themes. 100% prefers-reduced-motion compliance across all blocks.",
    href: "/docs/guides/changelog#350",
    id: "3.5.0",
    title: "Theme Studio, Installable Themes & Accessibility",
    version: "3.5.0",
  },
  {
    date: "Mar 7, 2026",
    description:
      "REST API with 6 endpoints, OpenAPI 3.1 spec, llms-full.txt, Book and Exposure Slider components, and per-component accessibility docs.",
    href: "/docs/guides/changelog#340",
    id: "3.4.0",
    title: "AI-First Developer Experience",
    version: "3.4.0",
  },
  {
    date: "Feb 21, 2026",
    description:
      "Gooey Popover, Agent Avatar, Animated Avatar Group, Animated Tooltip, and Scrubber components. Enhanced Grid Loader and Vercel OSS badge.",
    href: "/docs/guides/changelog#330",
    id: "3.3.0",
    title: "New Components & Enhancements",
    version: "3.3.0",
  },
  {
    date: "Feb 6, 2026",
    description:
      "Standalone SmoothUI CLI with ASCII header, Grid Loader with 65 preset patterns, and interactive tutorial blog section.",
    href: "/docs/guides/changelog#320",
    id: "3.2.0",
    title: "CLI & Grid Loader",
    version: "3.2.0",
  },
  {
    date: "Jan 29, 2026",
    description:
      "Magnetic Button, Notification Badge, Skeleton Loader, Animated Tabs, Animated Toggle, plus 6 new blocks including FAQ and Footer variants.",
    href: "/docs/guides/changelog#310",
    id: "3.1.0",
    title: "New Components & Blocks Expansion",
    version: "3.1.0",
  },
  {
    date: "Nov 5, 2025",
    description:
      "Complete monorepo restructure, Next.js 16, Fumadocs integration, Ultracite, Biome, and updated build system.",
    href: "/docs/guides/changelog#300",
    id: "3.0.0",
    title: "Monorepo Remake",
    version: "3.0.0",
  },
];
