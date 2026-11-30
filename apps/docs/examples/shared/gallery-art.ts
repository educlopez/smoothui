const LOCAL_ART = "/examples/gallery-art";

export const GALLERY_ART = {
  alpine: {
    alt: "Alpine peaks above a sunlit valley",
    src: `${LOCAL_ART}/alpine-dawn.webp`,
  },
  canyon: {
    alt: "Orange light falling into a canyon",
    src: "/images/figma/bg-9.webp",
  },
  cinema: {
    alt: "Open-air cinema under garden lights",
    src: `${LOCAL_ART}/open-air-cinema.webp`,
  },
  coast: {
    alt: "Foaming surf on a black-sand coast",
    src: `${LOCAL_ART}/volcanic-coast.webp`,
  },
  cove: {
    alt: "Warm sandstone cliffs above a calm cove",
    src: `${LOCAL_ART}/tidal-cove.webp`,
  },
  dawn: {
    alt: "Surfers walking towards the ocean at sunrise",
    src: `${LOCAL_ART}/dawn-patrol.webp`,
  },
  dunes: { alt: "Pink dunes at dusk", src: "/hero/pink-dunes.jpg" },
  estuary: {
    alt: "Birds above a green estuary",
    src: "/scenes/why-choose.webp",
  },
  forest: {
    alt: "Warm sunbeams between evergreen trees",
    src: `${LOCAL_ART}/emerald-forest.webp`,
  },
  glacier: {
    alt: "Pale icebergs in a calm lagoon",
    src: `${LOCAL_ART}/glacial-lagoon.webp`,
  },
  meadow: {
    alt: "A meadow under an open sky",
    src: "/scenes/skill-meadow.webp",
  },
  river: {
    alt: "A turquoise river winding through sandstone",
    src: `${LOCAL_ART}/turquoise-canyon.webp`,
  },
  supper: {
    alt: "Candlelit tables in an open courtyard",
    src: `${LOCAL_ART}/supper-club.webp`,
  },
  terraces: {
    alt: "Olive and gold rice terraces",
    src: `${LOCAL_ART}/emerald-terraces.webp`,
  },
  terracotta: {
    alt: "Wind-shaped terracotta dunes",
    src: `${LOCAL_ART}/terracotta-dunes.webp`,
  },
  wind: {
    alt: "Wind turbine beneath a blue sky",
    src: "/images/figma/bg-5.webp",
  },
  yoga: {
    alt: "Sunrise yoga on a terrace above the sea",
    src: `${LOCAL_ART}/sunrise-yoga.webp`,
  },
} as const;

export type GalleryArtwork = keyof typeof GALLERY_ART;
