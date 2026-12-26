"use client";

import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useMaterialAudio } from "./material-audio";
import { createPeelSounds, type Rasp } from "./peel-sounds";

export { type MaterialOutput, useMaterialAudio } from "./material-audio";
export { createPeelSounds, grain, noiseFor, type Rasp } from "./peel-sounds";

import { cn } from "@repo/smoothui-utils";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

type Vec = [number, number];

/** Drag this far (px) before a press counts as a peel, not a tap. */
const TAP_SLOP = 5;
/** Room around the card so the part still stuck keeps its own shadow. */
const ROOM = 48;
/** Light from the top left, slightly in front (x right, y down, z out). */
const LIGHT: [number, number, number] = (() => {
  const l: [number, number, number] = [-0.35, -0.55, 1];
  const n = Math.hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();
/** Below this the flap is not drawn. */
const FLAT = 0.002;
/** How high (px) a sticker floats while it is held. */
const LIFT = 26;
/** Pointer speed (px/s) that tears a paper sticker instead of peeling it. */
const TEAR_SPEED = 2400;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const smooth = (from: number, to: number, dt: number, rate: number) =>
  from + (to - from) * (1 - Math.exp(-dt * rate));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const rotate = ([x, y]: Vec, a: number): Vec => [
  x * Math.cos(a) - y * Math.sin(a),
  x * Math.sin(a) + y * Math.cos(a),
];

/** Clips a polygon to the convex half-plane where keep(p) >= 0. */
const clip = (points: Vec[], keep: (p: Vec) => number): Vec[] => {
  const out: Vec[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const da = keep(a);
    const db = keep(b);
    if (da >= 0) {
      out.push(a);
    }
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
};

const rect = (x0: number, y0: number, x1: number, y1: number): Vec[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

const area = (points: Vec[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) / 2;
};

const polygon = (points: Vec[]) =>
  points.length < 3
    ? "polygon(0 0, 0 0, 0 0)"
    : `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;

/**
 * A linear gradient along `n` over a w x h box, with stops given in px from
 * the line dot(p, n) = fold. CSS measures gradient angles clockwise from
 * "to top", so the direction (nx, ny) is atan2(nx, -ny).
 */
const along = (
  w: number,
  h: number,
  n: Vec,
  fold: number,
  stops: [string, number][],
) => {
  const angle = (Math.atan2(n[0], -n[1]) * 180) / Math.PI;
  const length = Math.abs(w * n[0]) + Math.abs(h * n[1]) || 1;
  const at = (fold - dot([w / 2, h / 2], n)) / length + 0.5;
  const list = stops
    .map(([color, px]) => `${color} ${((at + px / length) * 100).toFixed(3)}%`)
    .join(", ");
  return `linear-gradient(${angle.toFixed(3)}deg, ${list})`;
};

/** Sum of the rotations of the element and its ancestors, in radians. */
export const totalRotation = (element: HTMLElement): number => {
  let angle = 0;
  let node: HTMLElement | null = element;
  for (let depth = 0; node && depth < 6; depth++) {
    const style = getComputedStyle(node);
    if (style.rotate && style.rotate !== "none") {
      const value = Number.parseFloat(style.rotate);
      angle += style.rotate.endsWith("rad") ? value : (value * Math.PI) / 180;
    }
    if (style.transform && style.transform !== "none") {
      const m = new DOMMatrix(style.transform);
      angle += Math.atan2(m.b, m.a);
    }
    node = node.parentElement;
  }
  return angle;
};

/** Pointer position in an element's own unrotated, unscaled frame. */
export const toFrame = (
  element: HTMLElement,
  clientX: number,
  clientY: number,
): Vec => {
  const r = element.getBoundingClientRect();
  const w = element.offsetWidth;
  const h = element.offsetHeight;
  const a = totalRotation(element);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const scale = r.width / (w * Math.abs(cos) + h * Math.abs(sin)) || 1;
  const dx = (clientX - (r.left + r.width / 2)) / scale;
  const dy = (clientY - (r.top + r.height / 2)) / scale;
  return [dx * cos + dy * sin + w / 2, -dx * sin + dy * cos + h / 2];
};

/** Keeps a grabbable portion inside the caller's visible play area. */
export function getCanvasOffsetLimits(
  anchor: HTMLElement,
  bounds: HTMLElement | null | undefined,
  centre: Vec,
  margin: number,
): (x: number, y: number) => Vec {
  if (!bounds) {
    return (x, y) => [x, y];
  }
  const box = bounds.getBoundingClientRect();
  const [left, top] = toFrame(anchor, box.left, box.top);
  const [right, bottom] = toFrame(anchor, box.right, box.bottom);
  const paddingX = Math.min(margin, (right - left) / 2);
  const paddingY = Math.min(margin, (bottom - top) / 2);
  return (x, y) => [
    clamp(x, left + paddingX - centre[0], right - paddingX - centre[0]),
    clamp(y, top + paddingY - centre[1], bottom - paddingY - centre[1]),
  ];
}

/**
 * Replaces the straight edge a half-plane clip left on the fold line with a
 * shared ragged path, so both halves of a tear fit each other.
 */
const tearEdge = (
  poly: Vec[],
  n: Vec,
  fold: number,
  path: { from: Vec; points: Vec[]; to: Vec } | null,
) => {
  const onLine = (p: Vec) => Math.abs(dot(p, n) - fold) < 0.01;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (!(onLine(a) && onLine(b))) {
      continue;
    }
    let points: Vec[];
    let shared = path;
    if (shared) {
      const forward =
        Math.hypot(a[0] - shared.from[0], a[1] - shared.from[1]) < 0.5;
      points = forward ? shared.points : [...shared.points].reverse();
    } else {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(2, Math.floor(length / 6));
      let drift = 0;
      points = [];
      for (let k = 1; k < count; k++) {
        drift = clamp(drift + (Math.random() - 0.5) * 2.6, -3.2, 3.2);
        const t = k / count;
        const fibre = Math.random() < 0.18 ? (Math.random() - 0.5) * 3 : 0;
        points.push([
          a[0] + (b[0] - a[0]) * t + n[0] * (drift + fibre),
          a[1] + (b[1] - a[1]) * t + n[1] * (drift + fibre),
        ]);
      }
      shared = { from: a, points, to: b };
    }
    return {
      path: shared,
      poly: [...poly.slice(0, i + 1), ...points, ...poly.slice(i + 1)],
    };
  }
  return { path, poly };
};

type Mode = "idle" | "peel" | "held" | "drop" | "settle";

interface Sim {
  angle: number;
  /** Direction from the fold toward the lifted side, unit length. */
  dir: Vec;
  fold: number;
  grab: Vec;
  lift: number;
  liftVel: number;
  mode: Mode;
  omega: number;
  rot: number;
  scale: number;
  shift: Vec;
  vel: number;
}

/** What a torn-off piece inherits so it carries on in the hand. */
interface Handoff {
  angle: number;
  dir: Vec;
  fold: number;
  grab: Vec;
  pointer: Vec;
  rot: number;
  shift: Vec;
}

interface Parts {
  backShade: HTMLDivElement;
  crease: HTMLDivElement;
  flap: HTMLDivElement;
  flapBack: HTMLDivElement;
  flapFront: HTMLDivElement;
  front: HTMLDivElement;
  root: HTMLButtonElement;
  shade: HTMLDivElement;
  shadowFlap: HTMLDivElement;
  shadowFlapShape: HTMLDivElement;
  shadowKeep: HTMLDivElement;
  shadowKeepShape: HTMLDivElement;
}

interface PieceProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  back: ReactNode;
  backClassName?: string;
  boundsRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
  first: boolean;
  hold?: Handoff;
  label: string;
  onMove: () => void;
  onTear: (keep: Vec[], torn: Vec[], hold: Handoff) => void;
  shape: Vec[] | null;
  sounds: ReturnType<typeof createPeelSounds>;
  tearable: boolean;
}

/**
 * One piece of a sticker on the page. It can be peeled (a 3D flap turning
 * around a straight fold, cut with a soft one-pixel mask, lit by its angle,
 * casting a blurred shadow), pulled clean off and carried, dropped anywhere
 * with a bounce, torn in two when a paper sticker is yanked, and turned over
 * with a tap to read its back.
 *
 * Peel: pulling the grabbed point a distance d lifts a lip first and then
 * folds over: depth L = max(lip, d / 2) and cos(angle) = 1 - d / L, so the
 * grabbed point stays under the pointer. Once the fold passes the far edge,
 * the sticker is off: it unfolds on a spring while the grabbed point keeps
 * following the pointer, floats on a shadow and swings with the drag. On
 * release it falls back onto the page and stays there.
 */
function StickerPiece({
  anchorRef,
  back,
  backClassName,
  boundsRef,
  children,
  first,
  hold,
  label,
  onMove,
  onTear,
  shape,
  sounds,
  tearable,
}: PieceProps) {
  const reduce = useHydrationSafeReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const refs = {
    backShade: useRef<HTMLDivElement>(null),
    crease: useRef<HTMLDivElement>(null),
    flap: useRef<HTMLDivElement>(null),
    flapBack: useRef<HTMLDivElement>(null),
    flapFront: useRef<HTMLDivElement>(null),
    front: useRef<HTMLDivElement>(null),
    root: useRef<HTMLButtonElement>(null),
    shade: useRef<HTMLDivElement>(null),
    shadowFlap: useRef<HTMLDivElement>(null),
    shadowFlapShape: useRef<HTMLDivElement>(null),
    shadowKeep: useRef<HTMLDivElement>(null),
    shadowKeepShape: useRef<HTMLDivElement>(null),
  };
  const sim = useRef<Sim>({
    angle: 0,
    dir: [Math.SQRT1_2, Math.SQRT1_2],
    fold: 0,
    grab: [0, 0],
    lift: 0,
    liftVel: 0,
    mode: "idle",
    omega: 0,
    rot: 0,
    scale: 1,
    shift: [0, 0],
    vel: 0,
  });
  /** The pointer, in the anchor's frame, with a smoothed velocity. */
  const pointer = useRef({ at: [0, 0] as Vec, t: 0, vel: [0, 0] as Vec });
  const press = useRef<{ moved: boolean; start: Vec } | null>(null);
  const rasp = useRef<Rasp | null>(null);
  const peeled = useRef(false);
  const frame = useRef(0);
  const last = useRef(0);
  const shapeRef = useRef(shape);
  shapeRef.current = shape;
  const latest = useRef({ onMove, onTear, tearable });
  latest.current = { onMove, onTear, tearable };
  const listeners = useRef<(() => void) | null>(null);

  const size = () => {
    const root = refs.root.current;
    return root ? { h: root.offsetHeight, w: root.offsetWidth } : null;
  };

  const outline = (w: number, h: number) =>
    shapeRef.current ?? rect(0, 0, w, h);

  const parts = (): Parts | null => {
    const found = Object.fromEntries(
      Object.entries(refs).map(([key, ref]) => [key, ref.current]),
    );
    return Object.values(found).every(Boolean)
      ? (found as unknown as Parts)
      : null;
  };

  const toAnchor = (clientX: number, clientY: number): Vec | null => {
    const anchor = anchorRef.current;
    return anchor ? toFrame(anchor, clientX, clientY) : null;
  };

  /** Anchor point to the piece's own frame, undoing its move and swing. */
  const toLocal = (p: Vec): Vec | null => {
    const box = size();
    if (!box) {
      return null;
    }
    const s = sim.current;
    const c: Vec = [box.w / 2, box.h / 2];
    const back_ = rotate(
      [p[0] - c[0] - s.shift[0], p[1] - c[1] - s.shift[1]],
      -s.rot,
    );
    return [c[0] + back_[0] / s.scale, c[1] + back_[1] / s.scale];
  };

  /** Where a point of the sticker lies on the page plane, with the fold. */
  const project = (s: Sim, q: Vec): Vec => {
    const a = dot(q, s.dir) - s.fold;
    if (a <= 0 || s.angle < FLAT) {
      return q;
    }
    const shift = s.fold + a * Math.cos(s.angle) - dot(q, s.dir);
    return [q[0] + s.dir[0] * shift, q[1] + s.dir[1] * shift];
  };

  const draw = () => {
    const box = size();
    const p = parts();
    if (!(box && p)) {
      return;
    }
    const s = sim.current;
    const { w, h } = box;
    const S = outline(w, h);
    const torn = shapeRef.current !== null;
    const n = s.dir;
    const { fold, angle, lift } = s;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const lifted = angle >= FLAT;

    p.root.style.transform =
      s.shift[0] || s.shift[1] || s.rot || s.scale !== 1
        ? `translate(${s.shift[0].toFixed(2)}px, ${s.shift[1].toFixed(2)}px) rotate(${s.rot.toFixed(5)}rad) scale(${s.scale.toFixed(4)})`
        : "";

    // The part still flat: clipped to the stuck side of the fold, and to
    // the torn outline when this is a piece.
    const base = torn ? S : rect(-ROOM, -ROOM, w + ROOM, h + ROOM);
    const keep = lifted ? clip(base, (q) => fold + 0.5 - dot(q, n)) : base;
    p.front.style.clipPath = lifted || torn ? polygon(keep) : "";

    // Lifted shadow of the flat part, while the sticker floats.
    if (lift > 0.4) {
      const flatPart = lifted ? clip(S, (q) => fold - dot(q, n)) : S;
      p.shadowKeepShape.style.clipPath = polygon(
        flatPart.map((q): Vec => [
          q[0] - LIGHT[0] * lift * 0.6,
          q[1] - LIGHT[1] * lift * 0.6,
        ]),
      );
      p.shadowKeep.style.filter = `blur(${(2 + lift * 0.3).toFixed(1)}px)`;
      p.shadowKeep.style.opacity = (0.32 / (1 + lift / 50)).toFixed(3);
      p.shadowKeep.style.visibility = "visible";
    } else {
      p.shadowKeep.style.visibility = "hidden";
    }

    if (!lifted) {
      p.flap.style.visibility = "hidden";
      p.shadowFlap.style.visibility = "hidden";
      return;
    }

    // The flap turns around the fold line, toward the viewer.
    p.flap.style.transformOrigin = `${(n[0] * fold).toFixed(2)}px ${(n[1] * fold).toFixed(2)}px`;
    p.flap.style.transform = `rotate3d(${(-n[1]).toFixed(5)}, ${n[0].toFixed(5)}, 0, ${(-angle).toFixed(5)}rad)`;
    p.flap.style.visibility = "visible";

    // Each face keeps the lifted side, with a soft one-pixel edge. The back
    // face is mirrored left to right, so its mask and outline are too.
    const nb: Vec = [-n[0], n[1]];
    const foldB = fold - w * n[0];
    const mask = along(w, h, n, fold, [
      ["transparent", -0.5],
      ["#000", 0.5],
    ]);
    const maskB = along(w, h, nb, foldB, [
      ["transparent", -0.5],
      ["#000", 0.5],
    ]);
    p.flapFront.style.maskImage = mask;
    p.flapFront.style.webkitMaskImage = mask;
    p.flapBack.style.maskImage = maskB;
    p.flapBack.style.webkitMaskImage = maskB;
    p.flapFront.style.clipPath = torn ? polygon(S) : "";
    p.flapBack.style.clipPath = torn
      ? polygon(S.map(([x, y]): Vec => [w - x, y]))
      : "";

    // Light on each face from its turned normal (-n sin, cos).
    const lit = (side: 1 | -1) =>
      clamp(
        (side *
          (-n[0] * sin * LIGHT[0] - n[1] * sin * LIGHT[1] + cos * LIGHT[2])) /
          LIGHT[2],
        0,
        1,
      );
    p.shade.style.opacity = (0.5 - 0.5 * lit(1)).toFixed(3);
    p.backShade.style.opacity = (0.16 - 0.16 * lit(-1)).toFixed(3);

    const reach = Math.max(0, Math.max(...S.map((q) => dot(q, n))) - fold);
    p.crease.style.backgroundImage = along(w, h, nb, foldB, [
      ["rgb(0 0 0 / 0.22)", 0],
      ["rgb(0 0 0 / 0.06)", 4],
      ["rgb(0 0 0 / 0)", 12],
      ["rgb(0 0 0 / 0)", Math.max(13, reach * 0.7)],
      ["rgb(0 0 0 / 0.06)", Math.max(14, reach)],
    ]);

    // Cast shadow of the flap: its footprint pushed away from the light by
    // its height, blurrier and fainter the higher it is.
    const cast = clip(S, (q) => dot(q, n) - fold).map((q): Vec => {
      const a = dot(q, n) - fold;
      const slide = fold + a * cos - dot(q, n);
      const height = a * sin + lift;
      return [
        q[0] + n[0] * slide - LIGHT[0] * height * 0.5,
        q[1] + n[1] * slide - LIGHT[1] * height * 0.5,
      ];
    });
    p.shadowFlapShape.style.clipPath = polygon(cast);
    const rise = reach * Math.max(0, sin) * 0.5 + lift;
    p.shadowFlap.style.filter = `blur(${(2.5 + rise * 0.15).toFixed(1)}px)`;
    p.shadowFlap.style.opacity = (
      (0.3 * smoothstep(0.04, 0.5, angle)) /
      (1 + rise / 120)
    ).toFixed(3);
    p.shadowFlap.style.visibility = "visible";
  };

  const stopRasp = () => {
    rasp.current?.stop();
    rasp.current = null;
  };

  /** Off the page: the rest of the sticker comes with the pointer. */
  const detach = (s: Sim, box: { h: number; w: number }) => {
    const S = outline(box.w, box.h);
    s.fold = Math.min(...S.map((q) => dot(q, s.dir))) - 0.5;
    s.mode = "held";
    s.vel = 0;
    stopRasp();
    sounds.playPop();
    sounds.playWhoosh(0.7);
  };

  /** A fast yank on paper splits it along the fold with a ragged edge. */
  const tear = (s: Sim, box: { h: number; w: number }) => {
    const S = outline(box.w, box.h);
    const n = s.dir;
    const keep = clip(S, (q) => s.fold - dot(q, n));
    const torn = clip(S, (q) => dot(q, n) - s.fold);
    const whole = area(S);
    if (area(keep) < whole * 0.15 || area(torn) < whole * 0.15) {
      return false;
    }
    const first_ = tearEdge(keep, n, s.fold, null);
    const second = tearEdge(torn, n, s.fold, first_.path);
    const length = first_.path
      ? Math.hypot(
          first_.path.to[0] - first_.path.from[0],
          first_.path.to[1] - first_.path.from[1],
        )
      : 200;
    stopRasp();
    sounds.playTear(length);
    const handoff: Handoff = {
      angle: s.angle,
      dir: n,
      fold: s.fold,
      grab: s.grab,
      pointer: pointer.current.at,
      rot: s.rot,
      shift: s.shift,
    };
    s.angle = 0;
    s.mode = "idle";
    press.current = null;
    peeled.current = true;
    listeners.current?.();
    latest.current.onTear(first_.poly, second.poly, handoff);
    return true;
  };

  const stepPeel = (s: Sim, dt: number, box: { h: number; w: number }) => {
    const local = toLocal(pointer.current.at);
    if (!local) {
      return;
    }
    const dx = s.grab[0] - local[0];
    const dy = s.grab[1] - local[1];
    const d = Math.hypot(dx, dy);
    const prevFold = s.fold;
    const prevAngle = s.angle;
    if (d < 0.5) {
      s.angle = smooth(s.angle, 0, dt, 24);
      return;
    }
    const k = 1 - Math.exp(-dt * 28);
    const nx = s.dir[0] + (dx / d - s.dir[0]) * k;
    const ny = s.dir[1] + (dy / d - s.dir[1]) * k;
    const len = Math.hypot(nx, ny) || 1;
    s.dir = [nx / len, ny / len];
    const lip = clamp(Math.min(box.w, box.h) * 0.22, 20, 64);
    const pulled = Math.max(0, dot(s.grab, s.dir) - dot(local, s.dir));
    const depth = Math.max(lip, pulled / 2);
    const wantAngle = Math.acos(clamp(1 - pulled / depth, -1, 1));
    const wantFold = dot(s.grab, s.dir) - depth;
    s.fold = s.angle < FLAT * 2 ? wantFold : smooth(s.fold, wantFold, dt, 24);
    s.angle = reduce ? wantAngle : smooth(s.angle, wantAngle, dt, 24);

    const speed = Math.hypot(...pointer.current.vel);
    if (
      latest.current.tearable &&
      speed > TEAR_SPEED &&
      s.angle > 1.1 &&
      tear(s, box)
    ) {
      return;
    }
    const S = outline(box.w, box.h);
    if (s.fold <= Math.min(...S.map((q) => dot(q, s.dir))) + 0.5) {
      detach(s, box);
      return;
    }
    rasp.current?.update(
      (Math.abs(s.fold - prevFold) + Math.abs(s.angle - prevAngle) * 40) / dt,
    );
  };

  /** In the hand: unfold, float, keep the grabbed point under the pointer. */
  const stepHeld = (s: Sim, dt: number, box: { h: number; w: number }) => {
    const k = 170;
    s.vel += (-k * s.angle - 2 * Math.sqrt(k) * 0.85 * s.vel) * dt;
    s.angle = Math.max(0, s.angle + s.vel * dt);
    if (reduce) {
      s.angle = 0;
    }
    s.lift = reduce ? LIFT : smooth(s.lift, LIFT, dt, 14);
    s.scale = 1 + s.lift / 520;
    const c: Vec = [box.w / 2, box.h / 2];
    const q = project(s, s.grab);
    const arm = rotate(
      [(q[0] - c[0]) * s.scale, (q[1] - c[1]) * s.scale],
      s.rot,
    );
    const reach = Math.hypot(...arm);
    if (!reduce && reach > 4) {
      const [vx, vy] = pointer.current.vel;
      const torque = (arm[0] * vy - arm[1] * vx) / reach;
      s.omega += torque * 0.012 * Math.min(reach / 110, 1) * dt;
    }
    // A weak pull back toward upright, so a sticker swings but never ends
    // up hanging upside down.
    s.omega += -s.rot * 5 * dt;
    s.omega *= Math.exp(-4.5 * dt);
    s.rot += s.omega * dt;
    const placed = rotate(
      [(q[0] - c[0]) * s.scale, (q[1] - c[1]) * s.scale],
      s.rot,
    );
    const { at } = pointer.current;
    s.shift = [at[0] - c[0] - placed[0], at[1] - c[1] - placed[1]];
  };

  /** Let go in the air: unfold the rest, fall, tap the page, settle. */
  const stepDrop = (s: Sim, dt: number): boolean => {
    if (reduce) {
      s.angle = 0;
      s.lift = 0;
      s.scale = 1;
      s.omega = 0;
      return false;
    }
    const k = 170;
    s.vel += (-k * s.angle - 2 * Math.sqrt(k) * 0.85 * s.vel) * dt;
    s.angle = Math.max(0, s.angle + s.vel * dt);
    const steps = 4;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      s.liftVel += (-260 * s.lift - 2 * Math.sqrt(260) * 0.55 * s.liftVel) * h;
      s.lift += s.liftVel * h;
      if (s.lift < 0) {
        s.lift = 0;
        const impact = -s.liftVel;
        if (impact > 20) {
          sounds.playStick(clamp(impact / 260, 0.2, 1.1));
        }
        s.liftVel = impact * 0.25 < 18 ? 0 : impact * 0.25;
      }
    }
    s.scale = 1 + s.lift / 520;
    s.omega += -s.rot * 4 * dt;
    s.omega *= Math.exp(-9 * dt);
    s.rot += s.omega * dt;
    return !(
      s.lift < 0.05 &&
      Math.abs(s.liftVel) < 0.5 &&
      s.angle < 0.004 &&
      Math.abs(s.omega) < 0.002
    );
  };

  /** Damped spring back to the page, in substeps; taps and bounces at 0. */
  const stepSettle = (s: Sim, dt: number): boolean => {
    if (reduce) {
      s.angle = 0;
      s.vel = 0;
      return false;
    }
    const stiffness = 210;
    const damping = 2 * Math.sqrt(stiffness) * 0.38;
    const steps = 4;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      s.vel += (-stiffness * s.angle - damping * s.vel) * h;
      s.angle += s.vel * h;
      if (s.angle < 0) {
        s.angle = 0;
        const impact = -s.vel;
        if (impact > 0.6) {
          sounds.playStick(clamp(impact / 9, 0.15, 1.1));
        }
        s.vel = impact * 0.28 < 0.5 ? 0 : impact * 0.28;
      }
    }
    return !(Math.abs(s.vel) < 0.03 && s.angle < 0.004);
  };

  /** Advances one frame; false once the sticker is at rest. */
  const step = (s: Sim, dt: number, box: { h: number; w: number }) => {
    switch (s.mode) {
      case "peel":
        stepPeel(s, dt, box);
        return true;
      case "held":
        stepHeld(s, dt, box);
        return true;
      case "drop":
        if (stepDrop(s, dt)) {
          return true;
        }
        Object.assign(s, {
          angle: 0,
          lift: 0,
          liftVel: 0,
          mode: "idle",
          omega: 0,
          scale: 1,
          vel: 0,
        });
        latest.current.onMove();
        return false;
      case "settle":
        if (stepSettle(s, dt)) {
          return true;
        }
        Object.assign(s, { angle: 0, mode: "idle", vel: 0 });
        return false;
      default:
        return false;
    }
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - (last.current || now)) / 1000) || 1 / 60;
    last.current = now;
    const box = size();
    const running = box ? step(sim.current, dt, box) : false;
    draw();
    frame.current = running ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    if (!frame.current) {
      last.current = 0;
      frame.current = requestAnimationFrame(tick);
    }
  };

  const release = () => {
    const s = sim.current;
    stopRasp();
    if (s.mode === "held") {
      const anchor = anchorRef.current;
      const box = size();
      if (anchor && box && boundsRef?.current) {
        const outlinePoints = outline(box.w, box.h);
        const xs = outlinePoints.map(([x]) => x);
        const ys = outlinePoints.map(([, y]) => y);
        const centre: Vec = [
          (Math.min(...xs) + Math.max(...xs)) / 2,
          (Math.min(...ys) + Math.max(...ys)) / 2,
        ];
        s.shift = getCanvasOffsetLimits(
          anchor,
          boundsRef.current,
          centre,
          24,
        )(...s.shift);
      }
      s.mode = "drop";
      s.liftVel = 0;
      sounds.playWhoosh(0.4, 0.16);
    } else if (s.mode === "peel") {
      s.vel = 0;
      s.mode = "settle";
    }
    run();
  };

  const track = (event: PointerEvent) => {
    const at = toAnchor(event.clientX, event.clientY);
    if (!at) {
      return;
    }
    const p = pointer.current;
    const now = performance.now();
    const dt = Math.max(1, now - p.t) / 1000;
    const k = 1 - Math.exp(-dt * 30);
    p.vel = [
      p.vel[0] + ((at[0] - p.at[0]) / dt - p.vel[0]) * k,
      p.vel[1] + ((at[1] - p.at[1]) / dt - p.vel[1]) * k,
    ];
    p.at = at;
    p.t = now;
  };

  /** Window listeners for the life of one press, so a torn piece inherits it. */
  const listen = () => {
    listeners.current?.();
    const move = (event: PointerEvent) => {
      // A release we never heard about (outside the window): let go now.
      if (event.buttons === 0) {
        up();
        return;
      }
      track(event);
      const s = sim.current;
      const pr = press.current;
      if (pr && !pr.moved && s.mode !== "held") {
        const local = toLocal(pointer.current.at);
        if (
          !local ||
          Math.hypot(local[0] - pr.start[0], local[1] - pr.start[1]) < TAP_SLOP
        ) {
          return;
        }
        pr.moved = true;
        s.angle = 0;
        s.grab = pr.start;
        s.mode = "peel";
        sounds.playPeelStart();
        rasp.current = sounds.startRasp();
      }
      run();
    };
    const up = (event?: Event) => {
      const pr = press.current;
      press.current = null;
      stop();
      if (!pr || pr.moved || sim.current.mode === "held") {
        // Only a release may dispatch the click that this flag suppresses.
        peeled.current = event?.type === "pointerup";
        release();
      }
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
      listeners.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    listeners.current = stop;
  };

  // A torn-off piece starts life in the hand, carrying on the same press.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once on mount with the handoff it was born with
  useEffect(() => {
    if (hold) {
      const s = sim.current;
      Object.assign(s, {
        angle: hold.angle,
        dir: hold.dir,
        fold: hold.fold,
        grab: hold.grab,
        rot: hold.rot,
        shift: hold.shift,
      });
      pointer.current = { at: hold.pointer, t: performance.now(), vel: [0, 0] };
      press.current = { moved: true, start: hold.grab };
      // Already all on the lifted side of the tear: it is off the page.
      s.mode = "held";
      s.vel = 0;
      listen();
      run();
    }
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      listeners.current?.();
      stopRasp();
    };
  }, []);

  // A tear changes this piece's outline: redraw it with the new edge.
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw only when the outline changes
  useEffect(() => {
    draw();
  }, [shape]);

  const flip = () => {
    sounds.playFlip();
    setFlipped((value) => !value);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || flipped) {
      return;
    }
    const at = toAnchor(event.clientX, event.clientY);
    const local = at && toLocal(at);
    const box = size();
    if (!(at && local && box)) {
      return;
    }
    pointer.current = { at, t: performance.now(), vel: [0, 0] };
    press.current = { moved: false, start: local };
    // Capture keeps the moves and the release coming even outside the
    // window; the window listeners below still hear them as they bubble.
    event.currentTarget.setPointerCapture(event.pointerId);
    listen();
  };

  /** A tap, Enter or Space turns the sticker over; a peel's release does not. */
  const onClick = () => {
    if (peeled.current) {
      peeled.current = false;
      return;
    }
    flip();
  };

  const backFace = (
    <div
      className={cn(
        "size-full overflow-hidden bg-[#f4f1ea] dark:bg-[#e2ded5]",
        backClassName,
      )}
    >
      {back}
    </div>
  );

  return (
    <button
      aria-pressed={flipped}
      className={cn(
        "perspective-[1400px] pointer-events-auto block w-full cursor-grab touch-none select-none text-left focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-4 active:cursor-grabbing",
        first ? "relative" : "absolute inset-0",
      )}
      onClick={onClick}
      onPointerDown={onPointerDown}
      ref={refs.root}
      type="button"
    >
      <span className="sr-only">{label}</span>

      {/* Shadow under the sticker while it floats in the hand. */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-0"
        ref={refs.shadowKeep}
      >
        <div className="size-full bg-black" ref={refs.shadowKeepShape} />
      </div>

      <div
        className={cn(
          "transform-3d relative",
          !reduce &&
            "transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
        )}
        style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
      >
        <div
          className={cn("backface-hidden relative", !flipped && "z-10")}
          ref={refs.front}
        >
          {children}
        </div>
        <div
          aria-hidden={!flipped}
          className="backface-hidden absolute inset-0 rotate-y-180 drop-shadow-[0_6px_10px_rgb(0_0_0/0.2)]"
          style={{
            clipPath: shape
              ? polygon(
                  shape.map(([x, y]): Vec => [
                    (refs.root.current?.offsetWidth ?? 0) - x,
                    y,
                  ]),
                )
              : undefined,
          }}
        >
          {backFace}
        </div>
      </div>

      {/* Shadow the lifted flap casts on the page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-0"
        ref={refs.shadowFlap}
      >
        <div className="size-full bg-black" ref={refs.shadowFlapShape} />
      </div>

      {/* The lifted flap: a 3D card with the sticker and its backing. */}
      <div
        aria-hidden="true"
        className="transform-3d pointer-events-none invisible absolute inset-0 will-change-transform"
        ref={refs.flap}
      >
        <div
          className="backface-hidden absolute inset-0 [mask-repeat:no-repeat]"
          ref={refs.flapFront}
        >
          {children}
          <div
            className="absolute inset-0 bg-black opacity-0"
            ref={refs.shade}
          />
        </div>
        <div
          className="backface-hidden absolute inset-0 rotate-y-180 [mask-repeat:no-repeat]"
          ref={refs.flapBack}
        >
          {backFace}
          <div
            className="absolute inset-0 bg-black opacity-0"
            ref={refs.backShade}
          />
          <div className="absolute inset-0" ref={refs.crease} />
        </div>
      </div>
    </button>
  );
}

interface Piece {
  hold?: Handoff;
  id: number;
  shape: Vec[] | null;
}

/**
 * A photo sticker: one piece to start with, two once a paper one is torn.
 * Every piece can be peeled, carried, dropped and turned over on its own.
 */
export interface PeelableStickerProps {
  back: ReactNode;
  backClassName?: string;
  /** Optional play area; released pieces remain reachable inside it. */
  boundsRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
  label: string;
  onChange?: () => void;
  sound?: boolean;
  tearable?: boolean;
}

export default function PeelableSticker({
  back,
  backClassName,
  boundsRef,
  children,
  label,
  onChange,
  sound = false,
  tearable = false,
}: PeelableStickerProps) {
  const sounds = createPeelSounds(useMaterialAudio(sound));
  const anchorRef = useRef<HTMLDivElement>(null);
  const [pieces, setPieces] = useState<Piece[]>([{ id: 0, shape: null }]);
  const torn = pieces.length > 1;
  const changed = () => onChange?.();

  return (
    <div className="relative" ref={anchorRef}>
      {pieces.map((piece, index) => (
        <StickerPiece
          anchorRef={anchorRef}
          back={back}
          backClassName={backClassName}
          boundsRef={boundsRef}
          first={index === 0}
          hold={piece.hold}
          key={piece.id}
          label={label}
          onMove={changed}
          onTear={(keep, tornShape, hold) => {
            setPieces((current) => [
              ...current.map((p) =>
                p.id === piece.id ? { ...p, shape: keep } : p,
              ),
              { hold, id: current.length, shape: tornShape },
            ]);
            changed();
          }}
          shape={piece.shape}
          sounds={sounds}
          tearable={tearable && !torn}
        >
          {children}
        </StickerPiece>
      ))}
    </div>
  );
}
