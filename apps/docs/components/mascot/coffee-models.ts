import type { Studio } from "./costume-mesh";
import type { COFFEE_OUTFITS } from "./costumes";

const cream = "#fff0d4",
  caramel = "#dd8535",
  cocoa = "#623626",
  porcelain = "#eee5da",
  mint = "#207059",
  milk = "#edc796";

type Coffee = (typeof COFFEE_OUTFITS)[number]["id"];

// Each drink has a different exposed band for the eyes, in model coordinates.
const windows = {
  affogato: [178, 296],
  cappuccino: [161, 316],
  caramel: [169, 329],
  espresso: [174, 301],
  frappuccino: [200, 350],
  "iced-latte": [165, 325],
} satisfies Record<Coffee, [number, number]>;

export function faceWindow(outfit: string) {
  return Object.entries(windows).find(([name]) => name === outfit)?.[1];
}

function cappuccino({ wrap, ball, rod }: Studio, d: number) {
  // Wide, open bowl with foam breaking the surface, not a second lid.
  wrap("#844f35", [
    [138, 181, d],
    [246, 176, d],
    [325, 160, d],
  ]);
  wrap(cream, [
    [320, 161, d + 2],
    [368, 143, d + 1],
    [404, 111, d - 4],
    [422, 77, d - 12],
  ]);
  wrap(caramel, [
    [338, 157, d + 4],
    [348, 153, d + 4],
  ]);
  wrap(cocoa, [
    [417, 84, d - 8],
    [435, 84, d - 8],
  ]);
  wrap(milk, [
    [126, 182, d + 4],
    [146, 182, d + 4],
  ]);
  wrap(
    cream,
    [
      [130, 176, d + 1],
      [103, 166, d],
      [83, 109, d * 0.75],
      [76, 54, d * 0.44],
    ],
    true,
  );
  for (const [x, y, r] of [
    [-115, 105, 33],
    [-63, 89, 44],
    [0, 80, 54],
    [60, 91, 40],
    [117, 107, 30],
  ]) {
    ball(cream, x, y, 0, r);
  }
  for (const x of [-92, -53, 12, 65, 84]) {
    rod(cocoa, [x, 103, d * 0.85], [x + 9, 96, d * 0.8], 4);
  }
}

function espresso({ wrap, plate, ball }: Studio, d: number) {
  // The cut-out follows the cup wall on the left, leaving a through handle.
  plate(
    porcelain,
    [
      [134, 180],
      [220, 180],
      [256, 211],
      [256, 270],
      [206, 320],
      [118, 320],
    ],
    -20,
    20,
    [
      [158, 207],
      [210, 207],
      [228, 223],
      [228, 258],
      [194, 294],
      [146, 294],
    ],
  );
  wrap("#422720", [
    [154, 164, d],
    [239, 160, d],
    [309, 148, d],
  ]);
  wrap(porcelain, [
    [139, 168, d + 5],
    [163, 167, d + 5],
  ]);
  wrap(cocoa, [
    [130, 159, d],
    [141, 160, d],
  ]);
  wrap(
    milk,
    [
      [124, 140, d - 6],
      [132, 151, d - 3],
    ],
    true,
  );
  ball(cream, -27, 119, 0, 39);
  ball(cream, 17, 118, 0, 28);
  wrap(porcelain, [
    [306, 149, d + 2],
    [335, 139, d],
    [373, 98, d - 10],
    [380, 78, d - 13],
  ]);
  wrap(cocoa, [
    [378, 82, d - 10],
    [390, 82, d - 10],
  ]);
  wrap(
    porcelain,
    [
      [382, 222, d + 70],
      [397, 207, d + 61],
      [413, 120, d + 16],
    ],
    true,
  );
}

function frappuccino({ rod, wrap, ball }: Studio, d: number) {
  // Cream meets the drink at eye level. Only the glass lip projects.
  wrap("#704338", [
    [182, 161, d],
    [360, 137, d],
  ]);
  wrap("#825044", [
    [181, 169, d + 4],
    [194, 169, d + 4],
  ]);
  rod(mint, [47, 168, 0], [125, -42, 0], 16);
  rod("#103e36", [124, -40, 0], [126, -43, 0], 11);
  wrap(
    cream,
    [
      [183, 159, d + 1],
      [153, 164, d + 5],
      [122, 138, d],
      [114, 105, d - 7],
    ],
    true,
  );
  wrap(
    cream,
    [
      [127, 120, d - 3],
      [92, 129, d + 2],
      [64, 91, d - 9],
      [57, 66, d - 17],
    ],
    true,
  );
  wrap(
    cream,
    [
      [73, 80, 54],
      [44, 85, 50, -7],
      [17, 51, 34, -18],
      [-13, 11, 11, -11],
      [-21, 3, 3, 1],
    ],
    true,
  );
  for (const [x, y, z] of [
    [-109, 153, d * 0.75],
    [-44, 139, d],
    [29, 164, d + 3],
    [82, 137, d * 0.81],
    [-41, 86, d * 0.92],
    [35, 96, d * 0.96],
  ]) {
    ball(cocoa, x, y, z, 8);
  }
  wrap(mint, [
    [355, 143, d + 7],
    [431, 131, d + 7],
  ]);
  wrap(cream, [
    [379, 140, d + 9],
    [390, 138, d + 9],
  ]);
  wrap(milk, [
    [428, 127, d],
    [494, 116, d - 4],
    [504, 108, d - 9],
  ]);
}

function macchiato({ plate, wrap, rod }: Studio, d: number) {
  // Straight-sided glass with a visible milk gradient at the base.
  wrap("#8c4c28", [
    [127, 135, d],
    [334, 130, d],
  ]);
  wrap(cream, [
    [74, 133, d],
    [115, 135, d],
    [127, 135, d],
  ]);
  wrap(caramel, [
    [72, 134, d + 2],
    [83, 134, d + 2],
  ]);
  for (const s of [-1, 1]) {
    for (const i of [-1, 0, 1]) {
      const x = i * 76;
      const y = i === 0 ? 122 : 146;
      plate(
        caramel,
        [
          [x - 15, 80],
          [x + 15, 80],
          [x + 10, y],
          [x, y + 8],
          [x - 10, y],
        ],
        s * (d + 1) - 3,
        s * (d + 1) + 3,
      );
    }
  }
  for (const i of [-1, 0, 1]) {
    rod(caramel, [-117, 73, i * 37], [117, 73, i * 37], 5);
    rod(caramel, [i * 64, 73, -d + 3], [i * 64, 73, d - 3], 5);
  }
  wrap(caramel, [
    [329, 130, d + 1],
    [367, 129, d + 1],
  ]);
  wrap(milk, [
    [366, 129, d],
    [427, 128, d],
  ]);
  wrap(cream, [
    [427, 128, d],
    [483, 127, d],
  ]);
  wrap("#c5ac94", [
    [482, 127, d],
    [500, 122, d - 3],
  ]);
}

function affogato({ wrap, ball, rod }: Studio, d: number) {
  // Vanilla scoop, wafer and a flared dessert glass on a short foot.
  rod(caramel, [66, 149, -18], [158, 16, -24], 18);
  ball(cream, -16, 116, 0, 108);
  ball(cream, 73, 137, 6, 54);
  for (const x of [-65, -12, 41]) {
    rod(cocoa, [x, 57, 79], [x + 24, 89, 101], 6);
  }
  wrap(cocoa, [
    [146, 184, d],
    [238, 173, d],
    [308, 154, d],
  ]);
  wrap(milk, [
    [140, 189, d + 5],
    [157, 189, d + 5],
  ]);
  wrap(
    porcelain,
    [
      [297, 158, d + 4],
      [330, 139, d],
      [363, 76, d * 0.65],
      [375, 35, 32],
      [409, 35, 32],
      [420, 110, d],
      [437, 112, d],
    ],
    true,
  );
}

function icedLatte({ wrap, rod, plate }: Studio, d: number) {
  const ice = "#d1e9e7";
  rod(mint, [32, 155, -35], [115, -25, -30], 14);
  for (const [x, y] of [
    [-90, 100],
    [-14, 76],
    [86, 122],
  ]) {
    plate(
      ice,
      [
        [x - 43, y - 22],
        [x + 20, y - 40],
        [x + 40, y + 25],
        [x - 24, y + 42],
      ],
      -34,
      35,
    );
  }
  wrap("#885232", [
    [130, 147, d],
    [330, 138, d],
  ]);
  wrap(ice, [
    [125, 154, d + 4],
    [141, 154, d + 4],
  ]);
  wrap(caramel, [
    [319, 139, d + 1],
    [350, 138, d],
  ]);
  wrap(milk, [
    [349, 138, d],
    [441, 132, d],
  ]);
  wrap(
    ice,
    [
      [433, 134, d + 2],
      [452, 131, d],
    ],
    true,
  );
}

const recipes = {
  affogato,
  cappuccino,
  caramel: macchiato,
  espresso,
  frappuccino,
  "iced-latte": icedLatte,
};
export function coffee(kit: Studio, outfit: Coffee, d: number) {
  recipes[outfit](kit, d);
}
