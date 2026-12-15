# Legacy catalogue review

**Scope:** 259 previews listed in the consolidated legacy comparator. This is a fixed audit cohort, not the current catalogue size. Eleven older components were revised before this inventory was frozen and are tracked in the first two review boards. Retired entries such as Voice Tide are not part of this count.

A preview is counted as **reviewed in depth** once its usable states and interactions have been checked live (including narrow screens and reduced motion where applicable). A working route or decoded poster alone does not count. Distinguish improvements **in develop**, **in PR**, or **local only** from reviews that **keep the original** and previews **pending visual review**. Update this ledger and the consolidated comparator when a batch changes state; compare by slug to prevent double counting.

| Batch | Previews | State |
| --- | ---: | --- |
| Pointer, scroll and demo surfaces | 9 | In develop, PR #313 |
| Controls and typography | 12 | In develop, PR #314 |
| Image and gallery | 5 | In develop, PR #315 |
| Progress and feedback | 4 | In develop, PR #316 |
| Navigation and file browsing | 4 | In develop, PR #317 |
| Form interactions | 3 | Float Input, OTP Slots, and Animated File Upload in develop, PR #318 |
| Scrubber | 1 | Reviewed; keep the original |
| Remaining forms | 5 | Auth Form, Country Picker, Duration Picker, Form, and Responsive Combobox in develop, PR #319 |
| Interface and interactions | 20 | 14 improvements in develop, PR #320; 6 originals retained after live checks |
| Interface, controls, feedback, and data display | 20 | 6 improvements in develop, PR #322; 14 originals retained after live checks |
| Priority regressions from the catalogue triage | 10 | Responsive geometry, currency formatting, and reduced-motion hydration in develop, PR #323 |
| Targeted touch, rendering, and compatibility checks | 21 | 6 improvements in develop, PR #325, 15 originals retained |
| Final live review | 145 | 3 improvements in develop, 142 originals retained |
| **Reviewed in depth** | **259** | **81 improvements in develop, 178 originals retained** |
| **Pending visual review** | **0** | Fixed legacy cohort complete |

The interface batch retains Ambient Fader, Detent Picker, Expandable Cards, Favicon Search, Morph Surface, and Music Toggle without changes.

The controls batch improves Digit Roll, Dot Morph Button, Download Fold, Pearl Press, Price Flow, and Social Selector. It retains Dither Chart, Dynamic Island, Emoji Reaction, GitHub Stars Animation, Motion Loader, Number Flow, Reaction Picker, Swap Panel, Switchboard Card, Theme Toggle, Tweet Card, Unlock Face ID, User Account Avatar, and Width Switch.

The separate SSR consistency pass addressed the warnings found in Dynamic Island, Emoji Reaction, Swap Panel, and Unlock Face ID. Their gestures were not redesigned.

The priority batch covers Perspective Text 3D, Orbital Image Wheel, and Wallet Card first. Gravity Letters, Kinetic Center Build, Scroll Reveal Paragraph, Short Slide Down, Preview Trail, Arcade Pixel, and AI Task List share a static first render that hydrates before enabling optional animation.

## Hydration follow-up

The triage flagged 43 previews with hydration attribute warnings. [PR #324](https://github.com/educlopez/smoothui/pull/324) fixed their initial render in develop. This is tracked separately from the in-depth counter; a clean hydration pass does not certify every animation or gesture.

| Cause | Previews | Fix |
| --- | ---: | --- |
| Text entrance | 17 | Keep the first render readable; remount only the animated layer when motion is enabled so the authored entrance still plays. |
| Phrase changes | 5 | Keep a stable first phrase and start the existing presence transitions once motion is allowed. |
| Scroll progress | 3 | Resolve the initial pose consistently; keep the progress drivers and timing. |
| Gesture and material styles | 9 | Render the same initial pose on client and server; leave the gestures and effects intact. |
| AI states | 8 | Stabilize the status presentation and nested orb. AI Message benefits from the Siri Orb fix without changing its own component. |
| Theme-dependent blending | 1 | Resolve the theme after hydration in the Shader Tint example; do not change the renderer. |

All 43 previews loaded in Chrome without hydration errors or attribute warnings at 375px in dark/reduced-motion mode and in the desktop motion-enabled pass. The original entrance movement was sampled on all 17 text entrances. Representative gestures were checked separately.

## Targeted validation

Six of 21 previews needed changes. Contribution Graph now reports dates consistently across time zones and exposes day details by keyboard and touch. The Vector Editor Toolbar demo fits its scene on narrow screens and maps touch coordinates to the scaled drawing. Gravity Stars, Jade Core, Liquid Metal, and Mercury Knot show stills from the existing render when WebGL is unavailable; the live animations are unchanged.

The other 15 kept their original implementations after scenario-specific checks: AI Orb Face, Cloth Drape, Drift Pool, Echo Basin, Facet Drift, Holographic Foil, Ink Studio, Orbital Prints, Particle Atlas, Pixel Loupe, Prism Reel, Proof Cursor, Rime Pane, Thermal Print, and Type Scanner. Thermal Print and Type Scanner keep legible live HTML without native canvas capture; they do not simulate the GPU animation in that mode.

## Final live review

All 145 remaining previews were checked at 375px in dark/reduced-motion mode and at desktop width in light/full-motion mode. Checks confirmed that the primary demo rendered with no page overflow or runtime errors. Depending on the component, a further probe verified a control, pointer movement, scroll, a settled transition, or changes between two live frames. Seventeen image transitions were also sampled at rest, mid-transition, and after settling. A motion sample does not certify every intermediate frame or optional setting.

Only three needed changes: Element Flow and Tidal Gauge now preserve their material without WebGL, and AI Context Meter opens its token breakdown on the first touch. Forced context loss and restoration were checked for Element Flow. AI Context Meter also dismisses the breakdown with Escape.
