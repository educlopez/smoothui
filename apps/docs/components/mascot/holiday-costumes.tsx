import { useLayoutEffect, useRef } from "react";
import {
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { faceWindow } from "./coffee-models";
import {
  fittedBrim,
  lidBottom,
  openHood,
  type Studio,
  studio,
} from "./costume-mesh";
import type { Outfit } from "./costumes";
import type { MATERIALS } from "./materials";
import type { Camera } from "./solid";
import { prepareUnfold } from "./unfold";
import { dress, fittedBody } from "./wardrobe-models";

type Holiday = Exclude<Outfit, "bare">;
type Material = (typeof MATERIALS)[number];
const wool = "#fff4dd",
  red = "#df2638",
  gold = "#ffbe30",
  pine = "#207458",
  leather = "#392329",
  brown = "#b77b51";

function santa(kit: Studio, d: number) {
  const { wrap, plate, ball } = kit;
  wrap(
    red,
    [
      [175, 170, d + 17],
      [111, 148, d + 12],
      [51, 109, d * 0.91, 14],
      [11, 68, d * 0.62, 51],
      [-5, 28, 25, 91],
    ],
    true,
  );
  plate(
    red,
    [
      [83, 12],
      [113, -4],
      [153, 7],
      [191, 49],
      [205, 91],
      [174, 98],
      [147, 54],
      [110, 32],
    ],
    -20,
    20,
  );
  ball(wool, 191, 100, 0, 34);
  fittedBrim(kit, wool, d);
  // The coat replaces the bottom, rather than wrapping an untrimmed cup.
  wrap(red, [
    [402, 141, d + 4],
    [409, 150, d + 14],
    [496, 136, d + 14],
  ]);
  wrap(leather, [
    [436, 149, d + 20],
    [466, 144, d + 20],
  ]);
  plate(
    gold,
    [
      [-32, 426],
      [32, 426],
      [32, 476],
      [-32, 476],
    ],
    d + 16,
    d + 29,
    [
      [-21, 436],
      [21, 436],
      [21, 466],
      [-21, 466],
    ],
  );
  plate(
    gold,
    [
      [0, 447],
      [23, 447],
      [23, 455],
      [0, 455],
    ],
    d + 21,
    d + 28,
  );
  wrap(wool, [
    [484, 142, d + 19],
    [510, 138, d + 19],
    [516, 130, d + 11],
  ]);
}

function reindeer({ plate, wrap, ball }: Studio, d: number) {
  for (const s of [-1, 1]) {
    const mirror = (points: [number, number][]): [number, number][] =>
      points.map(([x, y]) => [x * s, y]);
    plate(
      brown,
      mirror([
        [133, 146],
        [189, 124],
        [231, 126],
        [253, 139],
        [234, 159],
        [194, 175],
        [142, 179],
      ]),
      -15,
      15,
    );
    plate(
      "#f2ba98",
      mirror([
        [164, 149],
        [200, 137],
        [233, 139],
        [210, 154],
        [168, 164],
      ]),
      15,
      17,
    );
    plate(
      "#efca91",
      mirror([
        [53, 97],
        [46, 1],
        [52, -11],
        [68, -12],
        [76, -4],
        [81, 37],
        [114, 5],
        [127, 6],
        [133, 15],
        [129, 29],
        [85, 76],
        [85, 102],
      ]),
      -16,
      16,
    );
  }
  wrap(brown, [
    [412, 134, d],
    [489, 123, d],
    [508, 104, d - 8],
  ]);
  wrap(red, [
    [409, 147, d + 23],
    [453, 141, d + 23],
    [460, 134, d + 16],
  ]);
  plate(
    gold,
    [
      [-8, 433],
      [8, 433],
      [8, 457],
      [-8, 457],
    ],
    d + 19,
    d + 48,
  );
  ball(gold, 0, 470, d + 46, 30);
  plate(
    "#865420",
    [
      [-22, 467],
      [0, 471],
      [0, 475],
      [-22, 471],
    ],
    d + 64,
    d + 77,
  );
}
function winter(kit: Studio, d: number) {
  const { wrap, plate, ball } = kit;
  wrap(
    pine,
    [
      [173, 172, d + 18],
      [115, 162, d + 14],
      [65, 135, d + 4],
      [28, 91, d * 0.72],
      [15, 42, 37],
    ],
    true,
  );
  ball("#a8e1c2", 0, 3, 0, 34);
  fittedBrim(kit, pine, d);
  wrap("#a8e1c2", [
    [187, 182, d + 26],
    [203, 182, d + 26],
  ]);
  wrap("#396454", [
    [411, 137, d],
    [491, 123, d],
    [509, 105, d - 9],
  ]);
  wrap(red, [
    [403, 145, d + 17],
    [411, 155, d + 29],
    [463, 147, d + 29],
    [469, 138, d + 20],
  ]);
  wrap("#ff6860", [
    [423, 154, d + 31],
    [437, 152, d + 31],
  ]);
  plate(
    red,
    [
      [63, 441],
      [106, 433],
      [157, 507],
      [106, 526],
    ],
    d + 26,
    d + 48,
  );
  plate(
    wool,
    [
      [99, 515],
      [149, 496],
      [153, 501],
      [102, 521],
    ],
    d + 48,
    d + 50,
  );
}

function model(outfit: Holiday, material: Material) {
  const kit = studio();
  const d = material.depth / 2;
  const fitted = fittedBody(kit, outfit, d, material.cap[0]);
  if (outfit === "reindeer") {
    reindeer(kit, d);
    openHood(kit, d, brown, material.cap[0], [
      [-71, 70],
      [0, 58],
      [71, 70],
    ]);
  } else if (outfit === "santa" || outfit === "winter") {
    if (outfit === "santa") {
      santa(kit, d);
    } else {
      winter(kit, d);
    }
  } else {
    dress(kit, outfit, d);
  }
  const shell = kit.finish();
  const eyeKit = studio();
  for (const x of [-58, 58]) {
    eyeKit.plate(
      material.face,
      [
        [x - 18, -64],
        [x + 18, -64],
        [x + 18, 64],
        [x - 18, 64],
      ],
      -1,
      0.5,
    );
  }
  const eyes = eyeKit.finish();
  shell.add(eyes);
  shell.position.y = fitted ? 255 : 236;
  const root = new Group();
  root.add(shell);
  return { d, eyes, fitted, root, shell };
}

interface Props {
  eyeOpen: number;
  gazeX: number;
  gazeY: number;
  material: Material;
  onUnavailable: (value: boolean) => void;
  outfit: Holiday;
  pose: Camera;
  small: boolean;
  turn: number;
}
export function HolidayMark(props: Props) {
  const { material, outfit, small, turn, pose, gazeX, onUnavailable } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<(p: Props) => void>(() => undefined);
  const renderer = useRef<WebGLRenderer | null>(null);
  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node) {
      return;
    }
    const gl = node.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) {
      onUnavailable(true);
      return;
    }
    const engine = new WebGLRenderer({
      alpha: true,
      antialias: true,
      canvas: node,
      context: gl,
    });
    renderer.current = engine;
    const size = small ? 108 : 704;
    engine.setSize(size, size, false);
    return () => {
      engine.dispose();
      // Strict Mode can immediately reattach effects to the same canvas.
      queueMicrotask(() => {
        if (!node.isConnected) {
          engine.forceContextLoss();
        }
      });
      renderer.current = null;
    };
  }, [small, onUnavailable]);
  useLayoutEffect(() => {
    const engine = renderer.current;
    if (!engine) {
      return;
    }
    const camera = new OrthographicCamera(-318, 318, 318, -318, 1, 1600);
    camera.position.z = 800;
    const scene = new Scene();
    const light = new DirectionalLight(0xff_ff_ff, 2.1);
    light.position.set(-3, 6, 7);
    const { root, eyes, d, fitted, shell } = model(outfit, material);
    const [top, bottom] = fitted
      ? [lidBottom + 10, 393]
      : (faceWindow(outfit) ?? [140, 372]);
    const center = (top + bottom) / 2;
    const unfold = small ? prepareUnfold(shell, center) : null;
    const halfHeight = Math.min(64, (bottom - top) * 0.39);
    // Leave room for the recessed sidewalls when the face turns toward the pointer.
    const horizontalLimit =
      outfit === "tree" || outfit === "snowman" || outfit === "bauble"
        ? 36
        : 50;
    scene.add(root, new AmbientLight(0xff_ff_ff, 1.66), light);
    draw.current = (p) => {
      unfold?.(p.turn);
      root.rotation.set(-p.pose.pitch, p.pose.yaw, -p.pose.roll, "ZYX");
      const travel = (bottom - top) / 2 - halfHeight * p.eyeOpen;
      eyes.position.set(
        Math.max(-horizontalLimit, Math.min(horizontalLimit, p.gazeX)),
        -center - Math.max(-travel, Math.min(travel, p.gazeY)),
        d,
      );
      eyes.scale.y = (p.eyeOpen * halfHeight) / 64;
      engine.render(scene, camera);
    };
    return () => {
      root.traverse((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      });
    };
  }, [material, outfit, small]);
  useLayoutEffect(() => {
    if (!small || turn > 0) {
      draw.current(props);
    }
  });
  return (
    <canvas
      ref={canvas}
      hidden={small && turn === 0}
      aria-hidden={small || undefined}
      aria-label={small ? undefined : "SmoothUI mascot"}
      role={small ? undefined : "img"}
      data-mascot-outfit={outfit}
      data-mascot-yaw={pose.yaw.toFixed(3)}
      data-mascot-turn={turn.toFixed(3)}
      data-model-gaze={gazeX}
      className={small ? "size-9" : "aspect-square w-[76%] max-w-[19rem]"}
    />
  );
}
