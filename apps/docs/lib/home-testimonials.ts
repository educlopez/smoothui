import { sceneSrc } from "@docs/examples/shared/demo-fixtures";
import { testimonialPosterLandscapes } from "@docs/lib/landing-backgrounds";
import type {
  Testimonial,
  TestimonialSlot,
} from "@repo/smoothui/blocks/testimonials/testimonials-4";

export const TESTIMONIAL_CENTERS: { image: string; data: Testimonial }[] = [
  {
    data: {
      handle: "@orcdev",
      id: "orcdev",
      name: "OrcDev",
      quote:
        "Love your project Edu! Keep it up — can't wait to see what you cook next",
      tweetUrl: "https://x.com/orcdev/status/2007091382784303330",
    },
    image: sceneSrc(testimonialPosterLandscapes.first.id, "w-800"),
  },
  {
    data: {
      handle: "@jaykosai",
      id: "jaykosai",
      name: "jeth.eth",
      quote: "Planning to build something crazy with it.",
      tweetUrl: "https://x.com/jaykosai/status/1919079453017231481",
    },
    image: sceneSrc(testimonialPosterLandscapes.second.id, "w-800"),
  },
];

// Each filled side slot is a card on its active page and a square otherwise.
// A slot without a verified source stays decorative on every page.
export const TESTIMONIAL_SIDES: (TestimonialSlot | null)[] = [
  // left column: top, bottom
  null,
  {
    activePage: 1,
    data: {
      handle: "@Potato___Dragon",
      id: "potato",
      name: "Potato Dragon",
      quote:
        "I really liked the buttons on SmoothUI — that clickable kind of animation. Can you share it?",
      tweetUrl: "https://x.com/Potato___Dragon/status/1980544421121970512",
    },
  },
  // right column: top, bottom
  {
    activePage: 1,
    data: {
      handle: "@openhunts",
      id: "openhunts",
      name: "openhunts",
      quote: "I love this UI component from @educalvolpz!",
      tweetUrl: "https://x.com/openhunts/status/1980911462030950489",
    },
  },
  {
    activePage: 0,
    data: {
      handle: "@PeteCapeCod",
      id: "pete",
      name: "Peter Cruckshank",
      quote: "Checked out SmoothUI — some great stuff! Great job.",
      tweetUrl: "https://x.com/PeteCapeCod/status/1962707094395556337",
    },
  },
];
