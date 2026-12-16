import type { SolidMaterial } from "./solid";

export interface Material extends SolidMaterial {
  cap: readonly [string, string];
  face: string;
  faceStyle: "bare" | "inset" | "visor";
  name: string;
  rectangularEyes?: boolean;
  rim: string;
  wall: readonly [number, number, number];
  wallContrast: number;
}

// Art-directed pigment values do not change with the docs theme.
export const MATERIALS: readonly Material[] = [
  {
    bevel: 4,
    bulge: 0.006,
    cap: ["#454545", "#414141"],
    depth: 148,
    face: "#fafafa",
    faceStyle: "bare",
    name: "Hard shell",
    rectangularEyes: true,
    rim: "#383838",
    specular: 0,
    taper: 0.01,
    wall: [52, 52, 52],
    wallContrast: 0.22,
  },
  {
    bevel: 12,
    bulge: 0.029,
    cap: ["#525251", "#484847"],
    depth: 223,
    face: "#f0ede6",
    faceStyle: "inset",
    name: "Molded",
    rim: "#30302e",
    specular: 2,
    taper: 0.075,
    wall: [42, 42, 41],
    wallContrast: 0.35,
  },
  {
    bevel: 20,
    bulge: 0.042,
    cap: ["#665f62", "#514b4f"],
    depth: 194,
    face: "#f5eaf0",
    faceStyle: "visor",
    name: "Rubberized",
    rectangularEyes: true,
    rim: "#322931",
    specular: 2,
    taper: 0.125,
    wall: [47, 42, 47],
    wallContrast: 0.43,
  },
];
