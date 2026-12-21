import { coffee } from "./coffee-models";
import {
  fittedBrim,
  lidBottom,
  reflectedTint,
  type Studio,
} from "./costume-mesh";
import type { Outfit } from "./costumes";

const pine = "#146348",
  fir = "#228656",
  gold = "#ffbc27",
  red = "#d92540",
  snow = "#fff8e9",
  ink = "#292639",
  blue = "#447bea",
  ice = "#a5daff",
  pink = "#ef4680";
const bulbs = [gold, red, "#50cc96", "#68b3ff", "#ff79bc"];
type Extra = Exclude<Outfit, "bare" | "winter" | "santa" | "reindeer">;

function star({ plate }: Studio, x: number, y: number, z: number, r: number) {
  plate(
    gold,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      const size = i % 2 ? r * 0.48 : r;
      return [x + size * Math.sin(a), y - size * Math.cos(a)];
    }),
    z - 9,
    z + 9,
  );
}

// Run a cable across the front, down both flanks and around the back.
// The front bulbs sit above or below the entire swept eye area.
function strand({ rod, ball }: Studio, d: number, w: number, y: number) {
  const depth = d + 26;
  const path: [number, number, number][] = [];
  for (const sign of [1, -1]) {
    for (let i = -4; i <= 4; i++) {
      path.push([(sign * i * w) / 4, y + (i % 2 ? 14 : 0), sign * depth]);
    }
    path.push(
      [sign * (w + 12), y, sign * d],
      [sign * (w + 12), y + 14, 0],
      [sign * (w + 12), y, -sign * d],
    );
  }
  for (const [i, p] of path.entries()) {
    rod(pine, p, path[(i + 1) % path.length], 4);
    if (i % 2) {
      const [x, h, z] = p;
      rod(ink, p, [x, h + 12, z], 6);
      ball(bulbs[((i - 1) / 2) % bulbs.length], x, h + 20, z, 13);
    }
  }
}

function tree(kit: Studio, d: number) {
  const { wrap, ball } = kit;
  wrap(pine, [
    [108, 84, d * 0.8],
    [lidBottom, 188, d + 30],
  ]);
  wrap(fir, [
    [62, 53, 44],
    [163, 161, d + 22],
  ]);
  wrap(pine, [
    [29, 19, 17],
    [99, 125, d + 11],
  ]);
  star(kit, 0, 4, 0, 48);
  wrap(pine, [
    [402, 141, d + 4],
    [477, 195, d + 38],
  ]);
  wrap("#a14432", [
    [471, 76, 58],
    [520, 60, 48],
  ]);
  wrap("#da6140", [
    [478, 81, 62],
    [491, 81, 62],
  ]);
  strand(kit, d + 10, 180, 422);
  for (const side of [-1, 1]) {
    ball(red, side * 112, 199, d + 19, 14);
    ball(gold, side * 55, 134, d + 6, 11);
  }
}

function lights(kit: Studio, d: number) {
  const { wrap, rod, ball } = kit;
  wrap(
    ink,
    [
      [130, 164, d + 13],
      [78, 143, d + 8],
      [37, 96, d * 0.84],
      [18, 47, 38],
    ],
    true,
  );
  wrap(ink, [
    [408, 138, d + 7],
    [494, 123, d + 7],
    [508, 105, d],
  ]);
  strand(kit, d, 159, 102);
  strand(kit, d, 141, 414);
  for (const s of [-1, 1]) {
    const points: [number, number, number][] = [
      [171 * s, 116, 0],
      [193 * s, 213, 0],
      [194 * s, 296, 0],
      [153 * s, 428, 0],
    ];
    for (const [i, p] of points.slice(1).entries()) {
      rod(pine, points[i], p, 5);
    }
    ball(s === 1 ? red : gold, 193 * s, 213, 0, 16);
    ball(s === 1 ? blue : pink, 194 * s, 296, 0, 16);
  }
  // Folded wire loop above the dome.
  rod(pine, [-39, 40, 0], [9, -34, 0], 6);
  rod(pine, [9, -34, 0], [58, 39, 0], 6);
  ball(gold, 9, -34, 0, 19);
}

function elf(kit: Studio, d: number) {
  const { wrap, plate, ball } = kit;
  wrap(
    fir,
    [
      [174, 170, d + 16],
      [102, 138, d + 10],
      [46, 89, d * 0.78, 21],
      [9, 51, 43, 69],
      [-6, 17, 17, 111],
    ],
    true,
  );
  plate(
    fir,
    [
      [93, 5],
      [120, -6],
      [169, 16],
      [191, 49],
      [166, 63],
      [131, 36],
      [94, 29],
    ],
    -17,
    17,
  );
  ball(gold, 184, 59, 0, 28);
  fittedBrim(kit, red, d);
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 56;
      plate(
        red,
        [
          [x - 28, 169],
          [x, 116],
          [x + 28, 169],
        ],
        s * (d + 12) - 14,
        s * (d + 12) + 14,
      );
    }
  }
  wrap(pine, [
    [402, 142, d + 8],
    [502, 126, d + 8],
  ]);
  wrap(red, [
    [437, 144, d + 14],
    [460, 140, d + 14],
  ]);
  star(kit, 0, 448, d + 19, 30);
}

function bauble({ wrap, plate, rod, ball }: Studio, d: number) {
  wrap(red, [
    [228, 163, d + 12],
    [154, 156, d + 9],
    [91, 120, d + 3],
    [51, 78, 50],
    [41, 43, 33],
  ]);
  wrap(
    gold,
    [
      [53, 58, 43],
      [7, 54, 41],
    ],
    true,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    rod(
      gold,
      [26 * Math.cos(a), -17 + 26 * Math.sin(a), 0],
      [26 * Math.cos(b), -17 + 26 * Math.sin(b), 0],
      5,
    );
  }
  wrap(red, [
    [402, 152, d + 10],
    [466, 139, d + 7],
    [496, 90, 54],
    [513, 35, 29],
  ]);
  wrap(gold, [
    [415, 156, d + 16],
    [429, 154, d + 16],
  ]);
  wrap(gold, [
    [201, 178, d + 18],
    [229, 178, d + 18],
  ]);
  for (const s of [-1, 1]) {
    for (const x of [-92, -46, 0, 46, 92]) {
      const y = 152;
      plate(
        snow,
        [
          [x, y - 18],
          [x + 11, y],
          [x, y + 18],
          [x - 11, y],
        ],
        s * (d + 5) - 9,
        s * (d + 5) + 9,
      );
    }
    for (const x of [-59, 0, 59]) {
      ball(gold, x, 455, s * (d - 1), 10);
    }
  }
}

function snowman({ wrap, plate }: Studio, d: number) {
  wrap(
    ink,
    [
      [17, 123, d + 15],
      [185, 117, d + 12],
    ],
    true,
  );
  wrap(
    red,
    [
      [129, 122, d + 17],
      [181, 122, d + 17],
    ],
    true,
  );
  wrap(ink, [
    [177, 188, d + 34],
    [lidBottom, 188, d + 34],
  ]);
  wrap(
    snow,
    [
      [410, 148, d + 18],
      [469, 147, d + 16],
      [509, 109, d],
    ],
    true,
  );
  wrap(red, [
    [406, 157, d + 26],
    [451, 153, d + 26],
  ]);
  for (const x of [-108, -60, -12, 36, 84, 132]) {
    plate(
      "#af1d31",
      [
        [x, 407],
        [x + 19, 407],
        [x + 15, 450],
        [x - 4, 450],
      ],
      d + 25,
      d + 28,
    );
  }
  plate(
    red,
    [
      [76, 422],
      [123, 419],
      [177, 495],
      [132, 512],
    ],
    d + 21,
    d + 39,
  );
  plate(
    snow,
    [
      [123, 497],
      [167, 481],
      [173, 490],
      [129, 506],
    ],
    d + 39,
    d + 41,
  );
}

function sport({ wrap, plate, ball, rod }: Studio, d: number, ski: boolean) {
  const jacket = ski ? blue : pink;
  const trim = ski ? ice : "#ffaf64";
  wrap(
    jacket,
    [
      [173, 170, d + 19],
      [105, 153, d + 14],
      [53, 106, d * 0.82],
      [33, 48, 36],
    ],
    true,
  );
  ball(jacket, 0, 14, 0, 34);
  wrap(
    trim,
    [
      [122, 162, d + 19],
      [146, 170, d + 22],
    ],
    true,
  );
  wrap(ink, [
    [163, 181, d + 27],
    [229, 181, d + 27],
  ]);
  plate(
    trim,
    [
      [-153, 167],
      [153, 167],
      [139, 237],
      [42, 237],
      [0, 214],
      [-42, 237],
      [-139, 237],
    ],
    d + 23,
    d + 36,
  );
  for (const s of [-1, 1]) {
    plate(
      ink,
      [
        [10 * s, 178],
        [137 * s, 178],
        [126 * s, 225],
        [45 * s, 225],
        [10 * s, 204],
      ],
      d + 35,
      d + 40,
    );
    plate(
      ice,
      [
        [89 * s, 184],
        [110 * s, 184],
        [79 * s, 218],
        [58 * s, 218],
      ],
      d + 39,
      d + 41,
    );
  }
  wrap(jacket, [
    [404, 150, d + 14],
    [475, 140, d + 14],
  ]);
  wrap(trim, [
    [437, 150, d + 17],
    [451, 148, d + 17],
  ]);
  for (const s of [-1, 1]) {
    const x = s * 84;
    plate(
      ink,
      [
        [x - 39, 470],
        [x + 39, 470],
        [x + 39, 505],
        [x - 39, 505],
      ],
      -58,
      65,
    );
    if (ski) {
      rod(ink, [161 * s, 252, 4], [223 * s, 505, 42], 5);
      ball(blue, 165 * s, 270, 5, 21);
      rod(blue, [213 * s, 465, 36], [215 * s, 473, 37], 19);
      // Twin runners with upturned red tips.
      plate(
        blue,
        [
          [x - 32, 498],
          [x + 32, 498],
          [x + 32, 514],
          [x - 32, 514],
        ],
        -186,
        174,
      );
      plate(
        red,
        [
          [x - 32, 490],
          [x - 21, 478],
          [x + 21, 478],
          [x + 32, 490],
          [x + 32, 514],
          [x - 32, 514],
        ],
        171,
        197,
      );
    }
  }
  if (!ski) {
    plate(
      trim,
      [
        [-259, 462],
        [-206, 498],
        [206, 498],
        [259, 462],
        [262, 480],
        [213, 519],
        [-213, 519],
        [-262, 480],
      ],
      -79,
      79,
    );
  }
}

export function fittedBody(
  kit: Studio,
  outfit: Outfit,
  d: number,
  graphite: string,
) {
  if (
    outfit !== "santa" &&
    outfit !== "winter" &&
    outfit !== "elf" &&
    outfit !== "tree" &&
    outfit !== "bauble" &&
    outfit !== "ski" &&
    outfit !== "snowboard" &&
    outfit !== "snowman"
  ) {
    return false;
  }
  if (outfit === "tree" || outfit === "snowman" || outfit === "bauble") {
    const fabric = { bauble: "#ae1837", snowman: snow, tree: pine }[outfit];
    const shell: [number, number][] = [
      [-152, 226],
      [152, 226],
      [133, 416],
      [-133, 416],
    ];
    kit.plate(fabric, shell, -d, d - 8);
    kit.plate(fabric, shell, d - 8, d + 10, [
      [-108, 237],
      [108, 237],
      [132, 258],
      [119, 374],
      [100, 397],
      [-100, 397],
      [-119, 374],
      [-132, 258],
    ]);
    kit.plate(
      outfit === "snowman" ? graphite : reflectedTint(graphite, fabric),
      [
        [-139, 230],
        [139, 230],
        [123, 403],
        [-123, 403],
      ],
      d - 8,
      d,
    );
  } else {
    kit.wrap(graphite, [
      [lidBottom - 3, 151, d],
      [415, 131, d],
    ]);
  }
  return true;
}

export function dress(kit: Studio, outfit: Extra, d: number) {
  if (
    outfit === "espresso" ||
    outfit === "affogato" ||
    outfit === "iced-latte" ||
    outfit === "frappuccino" ||
    outfit === "cappuccino" ||
    outfit === "caramel"
  ) {
    coffee(kit, outfit, d);
    return;
  }
  if (outfit === "bauble") {
    bauble(kit, d);
    return;
  }
  if (outfit === "tree" || outfit === "snowman" || outfit === "elf") {
    ({ elf, snowman, tree })[outfit](kit, d);
    return;
  }
  if (outfit === "ski" || outfit === "snowboard") {
    sport(kit, d, outfit === "ski");
    return;
  }
  const color = ink;
  kit.wrap(color, [
    [112, 137, d],
    [168, 158, d],
    [213, 169, d],
    [279, 149, d],
    [415, 131, d],
  ]);
  kit.wrap(color, [
    [213, 181, d + 0.25],
    [279, 181, d + 0.25],
  ]);
  lights(kit, d);
}
