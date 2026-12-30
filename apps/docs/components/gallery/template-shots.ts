import type { StaticImageData } from "next/image";

import chatDesktop from "./shots/chat-template-desktop.webp";
import chatMobile from "./shots/chat-template-mobile.webp";
import dashboardDesktop from "./shots/dashboard-template-desktop.webp";
import dashboardMobile from "./shots/dashboard-template-mobile.webp";
import pitchesDesktop from "./shots/pitches-template-desktop.webp";
import pitchesMobile from "./shots/pitches-template-mobile.webp";
import workshopDesktop from "./shots/workshop-template-desktop.webp";
import workshopMobile from "./shots/workshop-template-mobile.webp";

export interface TemplateShot {
  alt: string;
  /** Shown under the frame, the way a kit labels its screens. */
  caption: string;
  image: StaticImageData;
  /** Phone shots sit at the width they were taken at, not full bleed. */
  narrow?: boolean;
}

/**
 * Screenshots per template, keyed by registry name.
 *
 * A template is a whole surface, so its page sells it the way a theme shop does:
 * stills of the real thing plus a live preview, not a wall of source. Reading a
 * chat app's source to decide whether you want it is the wrong order.
 *
 * The phone shot is taken from a real browser, not headless: headless Chrome
 * ignores a window narrower than roughly 500px and lays the page out wider before
 * cropping the image, so every capture came out looking clipped when the template
 * was fine. Load the preview route in a 390px iframe and crop that region.
 */
export const TEMPLATE_SHOTS: Record<string, TemplateShot[]> = {
  "chat-template": [
    {
      alt: "Chat template on a desktop viewport, with the conversation sidebar open",
      caption: "Sidebar, transcript and composer on a desktop viewport",
      image: chatDesktop,
    },
    {
      alt: "Chat template on a phone, with the conversation list behind a header button",
      caption: "The same surface at 390px",
      image: chatMobile,
      narrow: true,
    },
  ],
  "dashboard-template": [
    {
      alt: "Dashboard template overview on a desktop viewport, with KPI cards, a revenue chart and the sidebar open",
      caption:
        "Overview with the sidebar, KPIs and revenue on a desktop viewport",
      image: dashboardDesktop,
    },
    {
      alt: "Dashboard template overview on a phone, with the navigation behind a header button",
      caption: "The same overview at 360px",
      image: dashboardMobile,
      narrow: true,
    },
  ],
  "pitches-template": [
    {
      alt: "Pitches template on a desktop viewport, with the list of story pitches and one open with its brief",
      caption: "List and open pitch side by side on a desktop viewport",
      image: pitchesDesktop,
    },
    {
      alt: "Pitches template on a phone, showing the list of pitches",
      caption: "The list on its own at 360px",
      image: pitchesMobile,
      narrow: true,
    },
  ],
  "workshop-template": [
    {
      alt: "Workshop template on a desktop viewport, with the job list, a conversation and the assistant drafting a reply",
      caption: "Jobs, conversation and assistant on a desktop viewport",
      image: workshopDesktop,
    },
    {
      alt: "Workshop template on a phone, showing the job list",
      caption: "The job list on its own at 360px",
      image: workshopMobile,
      narrow: true,
    },
  ],
};
