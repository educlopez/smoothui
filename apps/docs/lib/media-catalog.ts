import {
  METADATA_SCENE,
  PHOTO_TABS,
  STACK_SCENES,
} from "@docs/examples/shared/demo-fixtures";
import { castAnimals, castPeople } from "@smoothui/data/cast";
import { somePeople } from "@smoothui/data/people";
import { productImages } from "@smoothui/data/products";
import { cards, events, landscapes, type Scene } from "@smoothui/data/scenes";
import { DEMO_CAST } from "../examples/shared/demo-cast";
import { blogArtworkIds } from "./blog-artwork";
import { testimonialPosterLandscapes } from "./landing-backgrounds";

export interface MediaAsset {
  alt: string;
  approved: boolean;
  author?: string;
  category: string;
  code: string;
  gender?: "female" | "male" | "nonbinary" | "unspecified";
  id: string;
  source?: string;
  species?: string;
  src: string;
  title?: string;
  usage: string[];
}

// Direct component-demo references (canvas and docs share one destination).
const demoUsage: Record<string, string[]> = {
  "bay-star": ["hover-expand"],
  "hana-park": [
    "card-swipe-deck",
    "hover-image-list",
    "interactive-image-selector",
  ],
  headphones: ["product-card"],
  "ines-moreau": ["card-swipe-deck"],
  "jun-park": ["interactive-image-selector"],
  "leaf-veiled": ["hover-expand"],
  "luca-moretti": [
    "ascii-render",
    "card-swipe-deck",
    "cursor-follow",
    "dither-image",
    "hover-image-list",
    "interactive-image-selector",
    "photo-stack",
    "time-machine-stack",
  ],
  "lugia-v": ["holographic-foil"],
  "mango-tabby": ["hover-expand", "time-machine-stack"],
  "maple-golden": [
    "ascii-render",
    "hover-expand",
    "photo-stack",
    "scroll-image-reveal",
    "time-machine-stack",
  ],
  "maya-solis": [
    "card-swipe-deck",
    "cursor-follow",
    "hover-image-list",
    "interactive-image-selector",
    "photo-stack",
    "time-machine-stack",
  ],
  "pokemon-card-back": ["holographic-foil"],
  "rio-macaw": ["hover-expand"],
  "sasha-kim": ["card-swipe-deck", "photo-stack", "time-machine-stack"],
  sneaker: ["product-card"],
  "zara-ndiaye": ["hover-image-list", "interactive-image-selector"],
};

// Consumers of the shared fictional identity pool retain source names and faces.
function addUsage(id: string, ...locations: string[]) {
  demoUsage[id] = [...(demoUsage[id] ?? []), ...locations];
}
for (const [slug, id] of Object.entries(blogArtworkIds)) {
  addUsage(id, `/blog/${slug}`);
}
for (const id of [
  "summit-clouds",
  "mist-waterfall",
  "glacial-lagoon",
  "terracotta-dunes",
  "winter-river",
]) {
  addUsage(id, "pin-gallery");
}
addUsage("tidal-cove", "glass-card", "landing");
addUsage("glacial-lagoon", "glass-card", "landing");
addUsage("summit-clouds", "video-modal", "prism-mosaic");
addUsage("winter-river", "prism-mosaic");
addUsage("mist-waterfall", "prism-mosaic", "prism-reel");
addUsage(DEMO_CAST.zara.id, "animated-list", "spectral-pass");
addUsage(DEMO_CAST.jun.id, "animated-list", "spectral-pass");
addUsage(DEMO_CAST.diego.id, "animated-list", "flow-hint");
addUsage(DEMO_CAST.maple.id, "dynamic-island", "peelable-sticker");
addUsage(DEMO_CAST.maya.id, "dynamic-island");
for (const tab of PHOTO_TABS) {
  addUsage(tab.scene, "phototab");
}
for (const id of STACK_SCENES) {
  addUsage(id, "scrollable-card-stack");
}
addUsage(METADATA_SCENE.id, "image-metadata-preview", "landing");
for (const item of events) {
  demoUsage[item.id] = ["apple-invites", "expandable-cards"];
}

const avatarConsumers: [string, number, number][] = [
  ["animated-avatar-group", 8, 0],
  ["apple-invites", 4, 30],
  ["expandable-cards", 4, 30],
  ["figma-comment", 1, 11],
  ["inline-testimonials", 3, 20],
  ["scrollable-card-stack", 3, 12],
  ["content-skeleton", 1, 3],
  ["social-hover-card", 1, 47],
  ["user-account-avatar", 1, 7],
  ["wallet-card", 7, 40],
];
for (const [demo, count, offset] of avatarConsumers) {
  for (const person of somePeople(count, offset)) {
    demoUsage[person.id] ??= [];
    demoUsage[person.id].push(demo);
  }
}

const testimonialPosterIds = new Set(
  Object.values(testimonialPosterLandscapes).map((asset) => asset.id),
);

function fromCatalog(items: Scene[], category: string): MediaAsset[] {
  return items.map((item) => ({
    ...item,
    approved: category === "Landscapes",
    category,
    code: `sceneById("${item.id}")`,
    usage: [
      ...new Set([
        ...(demoUsage[item.id] ?? []),
        ...(testimonialPosterIds.has(item.id) ? ["testimonials-4"] : []),
      ]),
    ].sort(),
  }));
}

const products: MediaAsset[] = productImages.map((item) => ({
  ...item,
  approved: false,
  category: "Products",
  code: JSON.stringify(item.src),
  usage: demoUsage[item.id] ?? [],
}));

export const mediaCatalog: MediaAsset[] = [
  ...fromCatalog(landscapes, "Landscapes"),
  ...fromCatalog(events, "Events"),
  ...fromCatalog(castPeople, "People"),
  ...fromCatalog(castAnimals, "Animals"),
  ...fromCatalog(cards, "Card art"),
  ...products,
];
