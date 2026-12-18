import { castAnimals, castPeople } from "./cast";

export interface Scene {
  /** Descriptive, and usable verbatim as alt text. */
  alt: string;
  author?: string;
  /** Slug, and the filename. Stable — safe to use as a React key. */
  id: string;
  /**
   * `photo` has a subject and wants to be seen; `abstract` is texture and is
   * safe to put type on top of. Pick by whether the image is the content or the
   * surface behind it.
   */
  kind: "photo" | "abstract";
  published?: string;
  source?: string;
  src: string;
  /** Optional editorial title for artwork. */
  title?: string;
  /** Roughly how bright the image is, for choosing overlay and text colour. */
  tone: "light" | "dark";
}

/**
 * Card art, for demos where the component is a finish applied over a printed
 * face — holographic foil above all. The artwork carries the whole card, so a
 * demo needs no fake name, HP or rarity block built around it.
 */
export const collectibleCard = {
  back: {
    alt: "Blue Pokémon trading card back with a Poké Ball",
    id: "pokemon-card-back",
    kind: "photo",
    src: "/examples/holographic-foil/reverse.webp",
    title: "Pokémon card back",
    tone: "dark",
  },
  front: {
    alt: "Japanese Lugia V holographic trading card",
    id: "lugia-v",
    kind: "photo",
    src: "/examples/holographic-foil/lugia-v.webp",
    title: "Lugia V",
    tone: "light",
  },
} as const satisfies Record<string, Scene>;

export const cards: Scene[] = [collectibleCard.front, collectibleCard.back];

/** Free-to-use Unsplash nature photography hosted with the demos. */
export const landscapes: Scene[] = [
  {
    alt: "Black volcanic sand, Atlantic surf, and cliffs under a cloudy sky",
    author: "Chris Ried",
    id: "volcanic-coast",
    kind: "photo",
    published: "2019-06-02",
    source:
      "https://unsplash.com/es/fotos/brown-and-grey-island-hill-durante-el-dia-nublado-79NfyK85Ahc",
    src: "/examples/gallery-art/volcanic-coast.webp",
    title: "Volcanic coast",
    tone: "dark",
  },
  {
    alt: "Ridges of amber sand curving under the open sky",
    author: "Mike Iukhtenko",
    id: "terracotta-dunes",
    kind: "photo",
    published: "2019-03-28",
    source: "https://unsplash.com/es/fotos/sand-dune-zuueig1w8WI",
    src: "/examples/gallery-art/terracotta-dunes.webp",
    title: "Terracotta dunes",
    tone: "light",
  },
  {
    alt: "Bright green stepped rice terraces viewed from above",
    author: "Doan Tuan",
    id: "emerald-terraces",
    kind: "photo",
    published: "2016-12-06",
    source:
      "https://unsplash.com/es/fotos/fotografia-aerea-de-green-mountain-3QFQOxGCVmE",
    src: "/examples/gallery-art/emerald-terraces.webp",
    title: "Emerald terraces",
    tone: "light",
  },
  {
    alt: "Sculpted blue ice floating against dark water",
    author: "James Ting",
    id: "glacial-lagoon",
    kind: "photo",
    published: "2024-04-17",
    source:
      "https://unsplash.com/es/fotos/un-grupo-de-pajaros-sentados-en-la-cima-de-un-iceberg-EjC77-MYkmo",
    src: "/examples/gallery-art/glacial-lagoon.webp",
    title: "Glacial lagoon",
    tone: "light",
  },
  {
    alt: "Turquoise water threading between boulders in a rocky canyon",
    author: "Vruyr Martirosyan",
    id: "turquoise-canyon",
    kind: "photo",
    published: "2018-11-27",
    source:
      "https://unsplash.com/es/fotos/rocas-en-el-cuerpo-de-agua-euRl2gqPJAY",
    src: "/examples/gallery-art/turquoise-canyon.webp",
    title: "Turquoise canyon",
    tone: "dark",
  },
  {
    alt: "Rocky alpine slopes under a mauve sky",
    author: "Vedant Chopra",
    id: "alpine-dawn",
    kind: "photo",
    published: "2026-11-03",
    source:
      "https://unsplash.com/es/fotos/pico-montanoso-cubierto-de-nieve-al-anochecer-Viet0eHw1-w",
    src: "/examples/gallery-art/alpine-dawn.webp",
    title: "Alpine dawn",
    tone: "light",
  },
  {
    alt: "Blue seawater in a rocky coastal cove framed by a branch",
    author: "Andrea Huls Pareja",
    id: "tidal-cove",
    kind: "photo",
    published: "2023-04-17",
    source:
      "https://unsplash.com/es/fotos/una-vista-de-un-cuerpo-de-agua-desde-un-acantilado-1_DAtvAFa3k",
    src: "/examples/gallery-art/tidal-cove.webp",
    title: "Tidal cove",
    tone: "dark",
  },
  {
    alt: "Dense green evergreens fading into mist across a hillside",
    author: "Kyle Glenn",
    id: "emerald-forest",
    kind: "photo",
    published: "2017-09-26",
    source: "https://unsplash.com/es/fotos/pinos-de-hoja-verde-SrASYZZpyjw",
    src: "/examples/gallery-art/emerald-forest.webp",
    title: "Emerald forest",
    tone: "dark",
  },
  {
    alt: "A white waterfall pouring down a shadowed rock face",
    author: "Kenneth Li",
    id: "mist-waterfall",
    kind: "photo",
    published: "2026-12-04",
    source:
      "https://unsplash.com/es/fotos/cascada-que-cae-sobre-rocas-cubiertas-de-musgo-POcSnVUkINg",
    src: "/examples/gallery-art/mist-waterfall.webp",
    title: "Mist waterfall",
    tone: "dark",
  },
  {
    alt: "Snowy firs reflected in a quiet blue river",
    author: "Ahmet Yüksek ✪",
    id: "winter-river",
    kind: "photo",
    published: "2026-12-04",
    source:
      "https://unsplash.com/es/fotos/cobertizo-de-barcos-de-madera-en-la-orilla-nevada-del-lago-acKbE9zMpz0",
    src: "/examples/gallery-art/winter-river.webp",
    title: "Winter river",
    tone: "dark",
  },
  {
    alt: "Clouds curling over a rocky mountain summit in low sunlight",
    author: "Josh Fotheringham",
    id: "summit-clouds",
    kind: "photo",
    published: "2026-12-13",
    source:
      "https://unsplash.com/es/fotos/pico-de-las-montanas-rocosas-en-luz-dorada-zf9rMzSUg3s",
    src: "/examples/gallery-art/summit-clouds.webp",
    title: "Cloudbreak summit",
    tone: "light",
  },
  {
    alt: "Sunlit coral-red sandstone walls inside a narrow slot canyon",
    author: "Sven King",
    id: "rose-slot",
    kind: "photo",
    published: "2019-11-25",
    source:
      "https://unsplash.com/es/fotos/papel-pintado-marron-y-rojo-r4rRdmr6MEo",
    src: "/examples/gallery-art/rose-slot.webp",
    title: "Rose sandstone",
    tone: "light",
  },
  {
    alt: "A blue sky framed by sculpted reddish canyon walls",
    author: "Cai Photography",
    id: "sandstone-window",
    kind: "photo",
    published: "2025-10-10",
    source:
      "https://unsplash.com/es/fotos/paredes-sinuosas-de-canon-de-arenisca-con-cielo-azul-8Qu6E39ecD8",
    src: "/examples/gallery-art/sandstone-window.webp",
    title: "Sandstone window",
    tone: "dark",
  },
  {
    alt: "Fine ridges on dark golden sand dunes in raking light",
    author: "Christian Weiss",
    id: "striated-dunes",
    kind: "photo",
    published: "2019-05-16",
    source:
      "https://unsplash.com/es/fotos/dunas-de-arena-durante-el-dia-r8eL7SY3lHA",
    src: "/examples/gallery-art/striated-dunes.webp",
    title: "Striated dunes",
    tone: "dark",
  },
  {
    alt: "An arid landscape backed by layered red sandstone cliffs",
    author: "Lydia S",
    id: "red-escarpment",
    kind: "photo",
    published: "2023-12-18",
    source:
      "https://unsplash.com/es/fotos/un-cuerpo-de-agua-rodeado-de-montanas-y-arboles-hpaYBzJWjGU",
    src: "/examples/gallery-art/red-escarpment.webp",
    title: "Red escarpment",
    tone: "dark",
  },
  {
    alt: "Scarlet poppies dotted across a green field under an open sky",
    author: "Agnese Rudzīte",
    id: "poppy-field",
    kind: "photo",
    published: "2026-02-20",
    source:
      "https://unsplash.com/es/fotos/campo-de-amapolas-rojas-y-acianos-azules-bajo-cielo-despejado-RnIdVaAmbjE",
    src: "/examples/gallery-art/poppy-field.webp",
    title: "Poppy field",
    tone: "light",
  },
  {
    alt: "A meadow of golden wildflowers in warm evening light",
    author: "Caleb Minear",
    id: "golden-meadow",
    kind: "photo",
    published: "2022-09-01",
    source:
      "https://unsplash.com/es/fotos/un-campo-de-flores-amarillas-kbDO7uStqfk",
    src: "/examples/gallery-art/golden-meadow.webp",
    title: "Golden meadow",
    tone: "dark",
  },
  {
    alt: "A wooded path carpeted with copper leaves",
    author: "Joey Genovese",
    id: "autumn-path",
    kind: "photo",
    published: "2020-10-21",
    source:
      "https://unsplash.com/es/fotos/arboles-marrones-y-verdes-durante-el-dia-tjA9rmcop2c",
    src: "/examples/gallery-art/autumn-path.webp",
    title: "Autumn path",
    tone: "dark",
  },
  {
    alt: "Light falling across the moss and leaf litter in an autumn woodland",
    author: "Markus Ojanperä",
    id: "sunlit-grove",
    kind: "photo",
    published: "2021-12-11",
    source:
      "https://unsplash.com/es/fotos/un-bosque-lleno-de-muchas-hojas-verdes-y-amarillas-B5Q8ehVOoVs",
    src: "/examples/gallery-art/sunlit-grove.webp",
    title: "Sunlit grove",
    tone: "light",
  },
  {
    alt: "Mist hanging over a green forest and rocky upland river",
    author: "pine  watt",
    id: "cloud-forest",
    kind: "photo",
    published: "2017-11-28",
    source: "https://unsplash.com/es/fotos/toma-aerea-del-bosque-2Hzmz15wGik",
    src: "/examples/gallery-art/cloud-forest.webp",
    title: "Cloud forest",
    tone: "dark",
  },
  {
    alt: "White sea foam surrounding stones on an aerial coastline",
    author: "Ruth Troughton",
    id: "shore-foam",
    kind: "photo",
    published: "2017-09-20",
    source:
      "https://unsplash.com/es/fotos/fotografia-aerea-de-playa-con-piedras-MenMX04sh_A",
    src: "/examples/gallery-art/shore-foam.webp",
    title: "Shore foam",
    tone: "light",
  },
  {
    alt: "Warm sunlight glancing off the sea beside an aerial coastal headland",
    author: "Derek Liang",
    id: "golden-headland",
    kind: "photo",
    published: "2017-05-19",
    source:
      "https://unsplash.com/es/fotos/cuerpo-de-agua-durante-el-dia-N61-GGQAp6Y",
    src: "/examples/gallery-art/golden-headland.webp",
    title: "Golden headland",
    tone: "light",
  },
  {
    alt: "An aerial bend in a rocky forested coastline with clear water",
    author: "Scott Taylor",
    id: "coastal-curve",
    kind: "photo",
    published: "2017-08-31",
    source:
      "https://unsplash.com/es/fotos/fotografia-a-vista-de-pajaro-de-la-carretera-cerca-de-un-cuerpo-de-agua-cercano-02a4DSekRVg",
    src: "/examples/gallery-art/coastal-curve.webp",
    title: "Coastal curve",
    tone: "dark",
  },
  {
    alt: "A bright wave line on a wide dark beach",
    author: "Jeremy Bishop",
    id: "ink-tide",
    kind: "photo",
    published: "2017-06-09",
    source:
      "https://unsplash.com/es/fotos/agua-del-oceano-bajo-el-cielo-gris-DFJahLoBHK4",
    src: "/examples/gallery-art/ink-tide.webp",
    title: "Ink tide",
    tone: "dark",
  },
  {
    alt: "A mountain and autumn trees mirrored in a calm lake",
    author: "Timo Wielink",
    id: "mirrored-peak",
    kind: "photo",
    published: "2026-05-11",
    source:
      "https://unsplash.com/es/fotos/montana-nevada-reflejada-en-un-lago-tranquilo-fqZc-qHvqyM",
    src: "/examples/gallery-art/mirrored-peak.webp",
    title: "Mirrored peak",
    tone: "dark",
  },
  {
    alt: "Bright blue-green alpine water surrounded by steep mountains",
    author: "Daniel Jacob",
    id: "sapphire-lake",
    kind: "photo",
    published: "2019-10-19",
    source:
      "https://unsplash.com/es/fotos/lago-glacial-y-montanas-bajo-el-cielo-azul-S84pCIjiEC4",
    src: "/examples/gallery-art/sapphire-lake.webp",
    title: "Sapphire lake",
    tone: "light",
  },
  {
    alt: "A textured blue glacier wall reflected in water",
    author: "Daniel Seßler",
    id: "glacier-face",
    kind: "photo",
    published: "2021-11-03",
    source:
      "https://unsplash.com/es/fotos/un-grupo-de-icebergs-flotando-en-el-agua-t0jqUGB9bd8",
    src: "/examples/gallery-art/glacier-face.webp",
    title: "Glacier face",
    tone: "light",
  },
  {
    alt: "Icebergs on still water under a muted pink and lavender sky",
    author: "Mèng Jiǎ",
    id: "rose-ice",
    kind: "photo",
    published: "2019-12-18",
    source: "https://unsplash.com/es/fotos/glaciar-de-hielo-FRmZlU1UJgc",
    src: "/examples/gallery-art/rose-ice.webp",
    title: "Rose ice",
    tone: "light",
  },
  {
    alt: "Snow over a dark river and a fast white waterfall",
    author: "Alessio Zappatore",
    id: "winter-cascade",
    kind: "photo",
    published: "2023-05-28",
    source:
      "https://unsplash.com/es/fotos/una-gran-cascada-esta-rodeada-de-rocas-cubiertas-de-nieve-Fkzv6nIbQNs",
    src: "/examples/gallery-art/winter-cascade.webp",
    title: "Winter cascade",
    tone: "light",
  },
  {
    alt: "Water tumbling past a green moss-covered cliff",
    author: "Jacek Smoter",
    id: "moss-waterfall",
    kind: "photo",
    published: "2016-11-05",
    source:
      "https://unsplash.com/es/fotos/cascadas-junto-a-la-montana-verde-rEGEeXPQ1FU",
    src: "/examples/gallery-art/moss-waterfall.webp",
    title: "Moss waterfall",
    tone: "dark",
  },
  {
    alt: "White falls over layered rock flowing into teal water",
    author: "Richard Dorran",
    id: "turquoise-falls",
    kind: "photo",
    published: "2019-09-12",
    source: "https://unsplash.com/es/fotos/cascadas-durante-el-dia-e56x9U4SaJs",
    src: "/examples/gallery-art/turquoise-falls.webp",
    title: "Turquoise falls",
    tone: "dark",
  },
];

export function natureScene(id: string): Scene {
  const item = landscapes.find((entry) => entry.id === id);
  if (!item) {
    throw new Error(`Missing nature collection image: ${id}`);
  }
  return item;
}

export const events: Scene[] = [
  {
    alt: "People watching an outdoor screen in a garden at dusk",
    author: "Wemax Projectors",
    id: "open-air-cinema",
    kind: "photo",
    published: "2022-10-15",
    source:
      "https://unsplash.com/es/fotos/un-hombre-y-una-mujer-sentados-sobre-una-manta-frente-a-un-letrero-btZ1tRRd7fU",
    src: "/examples/gallery-art/open-air-cinema.webp",
    title: "Open-Air Cinema",
    tone: "dark",
  },
  {
    alt: "Surfers walking by the sea in golden light",
    author: "Febiyan",
    id: "dawn-patrol",
    kind: "photo",
    published: "2020-01-29",
    source:
      "https://unsplash.com/es/fotos/mujer-en-bikini-blanco-caminando-en-la-playa-durante-la-puesta-del-sol-hfrKpacEucE",
    src: "/examples/gallery-art/dawn-patrol.webp",
    title: "Dawn Patrol",
    tone: "light",
  },
  {
    alt: "A long outdoor dinner table under warm string lights",
    author: "Brittney Weng",
    id: "supper-club",
    kind: "photo",
    published: "2026-11-24",
    source:
      "https://unsplash.com/es/fotos/mesa-larga-de-madera-para-celebrar-1tCM_oBKja0",
    src: "/examples/gallery-art/supper-club.webp",
    title: "Supper Club",
    tone: "dark",
  },
  {
    alt: "A group practicing yoga on a beach in golden light",
    author: "Tomi Saputra",
    id: "sunrise-yoga",
    kind: "photo",
    published: "2025-10-18",
    source:
      "https://unsplash.com/es/fotos/gente-practicando-yoga-en-una-playa-al-atardecer-ilv0SbJUVa0",
    src: "/examples/gallery-art/sunrise-yoga.webp",
    title: "Sunrise Yoga",
    tone: "light",
  },
];

export const sceneById = (id: string): Scene | undefined =>
  landscapes.find((item) => item.id === id) ??
  events.find((item) => item.id === id) ??
  cards.find((item) => item.id === id) ??
  castPeople.find((item) => item.id === id) ??
  castAnimals.find((item) => item.id === id);
