import type { GalleryArtwork } from "@docs/examples/shared/gallery-art";
import type {
  KeepsakeTransitionProps,
  PhotoTransitionProps,
  StackTransitionProps,
  SymbolTransitionProps,
  TypeTransitionProps,
} from "@repo/smoothui/components/motion-switch";
import {
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Heart,
  LockKeyhole,
  LockKeyholeOpen,
  Moon,
  PartyPopper,
  Pause,
  Play,
  Plus,
  Send,
  Star,
  Sun,
} from "lucide-react";

export const icons = {
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Heart,
  LockKeyhole,
  LockKeyholeOpen,
  Moon,
  PartyPopper,
  Pause,
  Play,
  Plus,
  Send,
  Star,
  Sun,
};
type Icon = keyof typeof icons;
interface Base<T extends { effect?: string }, Category extends string> {
  category: Category;
  effect: NonNullable<T["effect"]>;
  title: string;
}
type Photo = Base<PhotoTransitionProps, "Photos"> & {
  first: GalleryArtwork;
  second: GalleryArtwork;
};
type Feedback = Base<SymbolTransitionProps, "Feedback"> & {
  first: Icon;
  second: Icon;
  labels?: [string, string];
};
type Type = Base<TypeTransitionProps, "Type"> & {
  first: string;
  second: string;
};
type Stack = Base<StackTransitionProps, "Stacks"> & {
  art: [GalleryArtwork, GalleryArtwork, GalleryArtwork];
};
type Keepsake = Base<KeepsakeTransitionProps, "Objects"> & {
  art: GalleryArtwork;
  caption: string;
};
export type Recipe = Photo | Feedback | Type | Stack | Keepsake;
export const categories = [
  "All",
  "Objects",
  "Feedback",
  "Photos",
  "Type",
  "Stacks",
] as const;

export const recipes: Recipe[] = [
  {
    art: "dawn",
    caption: "Side A",
    category: "Objects",
    effect: "record",
    title: "Vinyl sleeve",
  },
  {
    category: "Feedback",
    effect: "burst",
    first: "Heart",
    labels: ["128", "129"],
    second: "Heart",
    title: "Heart burst",
  },
  {
    category: "Photos",
    effect: "zipper",
    first: "cove",
    second: "coast",
    title: "Zipper cut",
  },
  {
    art: ["forest", "dawn", "terracotta"],
    category: "Stacks",
    effect: "fan",
    title: "Print fan",
  },
  {
    category: "Type",
    effect: "cascade",
    first: "Bonjour",
    second: "Bonsoir",
    title: "Letter cascade",
  },
  {
    art: "cinema",
    caption: "Admit one",
    category: "Objects",
    effect: "ticket",
    title: "Tear here",
  },
  {
    category: "Feedback",
    effect: "comet",
    first: "Send",
    labels: ["Send", "Sent"],
    second: "Check",
    title: "Send trail",
  },
  {
    category: "Photos",
    effect: "contact",
    first: "forest",
    second: "river",
    title: "Contact sheet",
  },
  {
    art: "alpine",
    caption: "",
    category: "Objects",
    effect: "folder",
    title: "Folder lift",
  },
  {
    art: ["alpine", "winter", "river"],
    category: "Stacks",
    effect: "index",
    title: "Notification stack",
  },
  {
    category: "Feedback",
    effect: "chime",
    first: "Bell",
    second: "BellRing",
    title: "Bell chime",
  },
  {
    art: "cove",
    caption: "Wish you were here.",
    category: "Objects",
    effect: "postcard",
    title: "Wish you were here",
  },
  {
    category: "Type",
    effect: "flipbook",
    first: "08:59",
    second: "09:00",
    title: "Split flap",
  },
  {
    category: "Photos",
    effect: "blinds",
    first: "terracotta",
    second: "glacier",
    title: "Vertical blinds",
  },
  {
    category: "Type",
    effect: "dissolve",
    first: "Offline",
    second: "Online",
    title: "Dust to type",
  },
  {
    category: "Feedback",
    effect: "ink",
    first: "Bookmark",
    labels: ["Save", "Saved"],
    second: "BookmarkCheck",
    title: "Save ink",
  },
  {
    category: "Photos",
    effect: "film",
    first: "alpine",
    second: "summit",
    title: "Film advance",
  },
  {
    art: "river",
    caption: "Summer '26",
    category: "Objects",
    effect: "instant",
    title: "Instant print",
  },
  {
    art: ["coast", "cove", "terracotta"],
    category: "Stacks",
    effect: "dock",
    title: "Dock lift",
  },
  {
    category: "Feedback",
    effect: "lock",
    first: "LockKeyhole",
    labels: ["Locked", "Unlocked"],
    second: "LockKeyholeOpen",
    title: "Latch release",
  },
  {
    category: "Type",
    effect: "concertina",
    first: "Unfold",
    second: "Expand",
    title: "Concertina",
  },
  {
    category: "Photos",
    effect: "ripple",
    first: "river",
    second: "dawn",
    title: "Stone ripple",
  },
  {
    art: ["terracotta", "forest", "glacier"],
    category: "Stacks",
    effect: "shuffle",
    title: "Dealer shuffle",
  },
  {
    art: "terraces",
    caption: "Field notes",
    category: "Objects",
    effect: "book",
    title: "Pocket journal",
  },
  {
    category: "Feedback",
    effect: "orbit",
    first: "Sun",
    second: "Moon",
    title: "Day orbit",
  },
  {
    category: "Type",
    effect: "decrypt",
    first: "••••••",
    second: "402918",
    title: "Decode digits",
  },
  {
    category: "Photos",
    effect: "mosaic",
    first: "terraces",
    second: "waterfall",
    title: "Tile scatter",
  },
  {
    art: ["terraces", "dawn", "coast"],
    category: "Stacks",
    effect: "float",
    title: "Floating lenses",
  },
  {
    category: "Feedback",
    effect: "spark",
    first: "Star",
    labels: ["Star", "Starred"],
    second: "Star",
    title: "Star glint",
  },
  {
    category: "Type",
    effect: "pendulum",
    first: "Swing",
    second: "Sway",
    title: "Pendulum",
  },
  {
    category: "Photos",
    effect: "curtain",
    first: "cinema",
    second: "supper",
    title: "Stage curtains",
  },
  {
    art: "forest",
    caption: "",
    category: "Objects",
    effect: "filmstrip",
    title: "Film transport",
  },
  {
    category: "Feedback",
    effect: "stamp",
    first: "Copy",
    labels: ["Copy", "Copied"],
    second: "Check",
    title: "Copy stamp",
  },
  {
    art: ["river", "terraces", "alpine"],
    category: "Stacks",
    effect: "terrace",
    title: "Map layers",
  },
  {
    art: "glacier",
    caption: "KEF",
    category: "Objects",
    effect: "tag",
    title: "Luggage tag",
  },
  {
    category: "Photos",
    effect: "domino",
    first: "coast",
    second: "cove",
    title: "Falling slats",
  },
  {
    category: "Type",
    effect: "typebar",
    first: "Issue 01",
    second: "Issue 02",
    title: "Type hammer",
  },
  {
    category: "Feedback",
    effect: "confetti",
    first: "Plus",
    labels: ["Join", "Joined"],
    second: "PartyPopper",
    title: "Finish line",
  },
  {
    category: "Photos",
    effect: "pinwheel",
    first: "dawn",
    second: "yoga",
    title: "Pinwheel",
  },
  {
    art: ["coast", "glacier", "terracotta"],
    category: "Stacks",
    effect: "helix",
    title: "Cover rail",
  },
  {
    category: "Type",
    effect: "elastic",
    first: "Breathe",
    second: "Release",
    title: "Elastic tracking",
  },
  {
    category: "Photos",
    effect: "scan",
    first: "glacier",
    second: "forest",
    title: "Scanner rows",
  },
  {
    category: "Feedback",
    effect: "pulse",
    first: "Play",
    second: "Pause",
    title: "Playback pulse",
  },
  {
    art: ["winter", "cove", "waterfall"],
    category: "Stacks",
    effect: "deal",
    title: "Deal three",
  },
  {
    category: "Photos",
    effect: "spiral",
    first: "supper",
    second: "cinema",
    title: "Clock sweep",
  },
  {
    category: "Type",
    effect: "split",
    first: "Sunrise",
    second: "Sunset",
    title: "Alternating rise",
  },
  {
    category: "Photos",
    effect: "shutters",
    first: "yoga",
    second: "terraces",
    title: "Horizontal louvers",
  },
  {
    category: "Type",
    effect: "carousel",
    first: "Tokyo",
    second: "Kyoto",
    title: "Glyph carousel",
  },
];
