"use client";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { createFilm } from "./blood-film";
import {
  createFluid,
  EDGE_SELECTOR,
  type Edge,
  type Layers,
  moveStamps,
} from "./blood-fluid";
import { attachDrawableSource } from "./drawable-stage";

/** Default tint, as linear channel weights rather than a page colour. */
export const BLOOD_TINT = [0.7, 0.015, 0.03] as const;
export type BloodTint = readonly [number, number, number];

interface Settings {
  amount: number;
  /** Seconds before a stain dries up and leaves. Zero keeps it. */
  linger?: number;
  mode: "splatter" | "flow" | "type";
  paused?: boolean;
  replay?: number | string;
  tint?: BloodTint;
}

const FILL_SECONDS = 1.1;
/** Backing pixels. A large retina window still gets about 1.5 per CSS pixel. */
const LONGEST_SIDE = 2560;
const STEP = 1 / 60;
/** Milliseconds of work per frame while reduced motion skips ahead. */
const SETTLE_BUDGET = 8;
/** Reduced motion skips ahead this far, in coarser steps. */
const SETTLE_STEPS = 200;
const SETTLE_STEP = 1 / 36;
const FADE_SECONDS = 2.6;
/** How long a press lasts before it counts as holding the wound open. */
const HOLD_SECONDS = 0.22;
const BODY = { flow: 1.1, splatter: 1, type: 0.75 } as const;

/** Narrowest new strip of top edge worth pouring from. */
const POUR_STRIP = 24;

/** What the blood is stuck to, so a resize can move it along. */
interface Anchor {
  element: Element | null;
  height: number;
  width: number;
  x: number;
  y: number;
}

/** Lowest opaque pixel of each lettering column, in CSS pixels. */
const findDrips = (image: HTMLCanvasElement, width: number, height: number) => {
  const probe = document.createElement("canvas");
  probe.width = Math.max(1, Math.round(width));
  probe.height = Math.max(1, Math.round(height));
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return [];
  }
  ctx.drawImage(image, 0, 0, probe.width, probe.height);
  const { data } = ctx.getImageData(0, 0, probe.width, probe.height);
  const points: { x: number; y: number }[] = [];
  for (let x = 0; x < probe.width; x += 2) {
    for (let y = probe.height - 1; y >= 0; y--) {
      if (data[(y * probe.width + x) * 4 + 3] > 140) {
        points.push({ x, y });
        break;
      }
    }
  }
  return points;
};

export const useBloodStage = ({
  amount,
  linger = 0,
  mode,
  paused = false,
  replay,
  tint = BLOOD_TINT,
}: Settings) => {
  const source = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const restart = useRef<(() => void) | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const reduced = useReducedMotion();
  // Live settings: changing one must not wipe the stains already there.
  const live = useRef({ amount, linger, paused, tint });
  useEffect(() => {
    live.current = { amount, linger, paused, tint };
    wake.current?.();
  }, [amount, linger, paused, tint]);

  useEffect(() => {
    const canvas = output.current;
    const content = source.current;
    const host = content?.parentElement;
    if (!(canvas && content && host)) {
      return;
    }
    const film = createFilm(canvas);
    if (!film) {
      return;
    }
    const fluid = createFluid();
    let frame = 0;
    let timer = 0;
    let last = 0;
    let now = 1;
    let latest = 1;
    let filledAt = -1;
    let visible = true;
    let stained = false;
    let body: number = BODY[mode];
    let held: { seconds: number; x: number; y: number } | null = null;
    let cursor: { x: number; y: number } | null = null;
    let lost = false;
    let started = false;
    let points: { x: number; y: number }[] = [];
    let edges: Edge[] = [];
    let anchor: Anchor | null = null;
    /** Stretch of the top edge that blood has already come from. */
    let poured = { left: 0, right: 0 };
    let settled: Layers | null = null;
    /** Drops still moving when last drawn, for a redraw between steps. */
    let shown: number[] = [];
    let settling = 0;

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      edges = Array.from(
        host.querySelectorAll<HTMLElement>(EDGE_SELECTOR),
        (element) => {
          const rect = element.getBoundingClientRect();
          return {
            bottom: rect.bottom - box.top,
            left: rect.left - box.left,
            right: rect.right - box.left,
            top: rect.top - box.top,
          };
        },
      );
    };
    const lettering = () =>
      content.querySelector("[data-loupe-layer]") ??
      content.firstElementChild ??
      content;
    const findAnchor = (): Anchor => {
      const box = canvas.getBoundingClientRect();
      if (mode === "type") {
        // The words themselves: their block can be wider than they are.
        const words = document.createRange();
        words.selectNodeContents(lettering());
        const { height, left, top, width } = words.getBoundingClientRect();
        return {
          element: null,
          height,
          width,
          x: left - box.left,
          y: top - box.top,
        };
      }
      for (const element of host.querySelectorAll(EDGE_SELECTOR)) {
        const { height, left, top, width } = element.getBoundingClientRect();
        if (width > 0) {
          return {
            element,
            height,
            width,
            x: left + width / 2 - box.left,
            // A pour hangs from the top edge, so it only moves sideways.
            y: mode === "flow" ? 0 : top - box.top,
          };
        }
      }
      return { element: null, height: 0, width: 0, x: box.width / 2, y: 0 };
    };
    const fillAt = () =>
      filledAt < 0 ? 0 : Math.min(1, (now - filledAt) / FILL_SECONDS + 0.001);
    const render = (layers: Layers) => {
      shown = layers.live;
      stained ||= layers.live.length + layers.body.length > 0;
      film.draw(layers, {
        body,
        fill: fillAt(),
        fillTime: Math.max(1, filledAt),
        linger: live.current.linger,
        now,
        tint: live.current.tint,
      });
    };
    const wetFor = () => {
      const { linger: stay } = live.current;
      return stay > 0 ? Math.min(18, stay * 0.8) : 18;
    };
    const busy = () => {
      const { linger: stay } = live.current;
      const drying = stay > 0 ? stay + FADE_SECONDS : 16;
      return held !== null || !fluid.idle || now - latest < drying;
    };
    const tick = (time: number) => {
      frame = 0;
      if (lost || !visible || live.current.paused) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(0.034, (time - last) / 1000) : STEP;
      last = time;
      now += dt;
      if (held) {
        held.seconds += dt;
        if (held.seconds > HOLD_SECONDS) {
          fluid.bleed(held.x, held.y, dt, now);
        }
      }
      if (held || !fluid.idle) {
        latest = now;
      }
      render(fluid.step(dt, now, edges, wetFor()));
      if (busy()) {
        frame = requestAnimationFrame(tick);
        return;
      }
      last = 0;
      if (live.current.linger > 0) {
        film.clear();
        stained = false;
      }
    };
    /** Reduced motion: work out where it all ends up and show only that. */
    const settle = () => {
      frame = 0;
      if (lost || live.current.paused) {
        return;
      }
      settled ??= { body: [], brush: [], live: [], track: [] };
      const all = settled;
      const keep = (layers: Layers) => {
        for (const name of ["body", "track"] as const) {
          for (const value of layers[name]) {
            all[name].push(value);
          }
        }
      };
      const until = performance.now() + SETTLE_BUDGET;
      while (settling > 0 && !fluid.idle) {
        if (performance.now() > until) {
          frame = requestAnimationFrame(settle);
          return;
        }
        settling -= 1;
        now += SETTLE_STEP;
        keep(fluid.step(SETTLE_STEP, now, edges));
      }
      keep(fluid.stop());
      settled = null;
      now += FILL_SECONDS;
      render(all);
      window.clearTimeout(timer);
      if (live.current.linger > 0) {
        timer = window.setTimeout(() => {
          film.clear();
          render({ body: [], brush: [], live: [], track: [] });
        }, live.current.linger * 1000);
      }
    };
    const play = (fresh = true) => {
      if (lost) {
        return;
      }
      latest = now;
      // Coming back from a pause carries on where it was.
      if (fresh || !settled) {
        settling = SETTLE_STEPS;
      }
      if (!frame) {
        frame = requestAnimationFrame(reduced ? settle : tick);
      }
    };
    wake.current = () => play(false);

    /** With `full`, the lettering is full already and only drips again. */
    const begin = (full = false) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!(width && height)) {
        return;
      }
      measure();
      fluid.clear();
      film.clear();
      settled = null;
      shown = [];
      if (mode === "flow") {
        started = true;
        poured = { left: 0, right: width };
        fluid.pour(0, width, live.current.amount, now);
        play();
      }
      if (mode === "type" && points.length) {
        started = true;
        if (!full) {
          filledAt = now;
        }
        const wait = full ? 0.2 : FILL_SECONDS * 0.6;
        // Small type has narrow gaps that full tension would close.
        const fontSize = Number.parseFloat(
          getComputedStyle(lettering()).fontSize,
        );
        body = Math.min(BODY.type, Math.max(0.2, fontSize / 350));
        // Uneven spacing with a floor, so neighbours do not braid together.
        const drop = Math.min(7, Math.max(4.2, fontSize / 30));
        let index = fluid.between(0, 8);
        while (index < points.length) {
          const { x, y } = points[Math.floor(index)];
          // Start where the wall lets go, or it would pool under the letters.
          if (fluid.slick(x, y) < 0.68) {
            index += 1;
            continue;
          }
          const heavy = fluid.between(0, 1) < 0.35;
          fluid.open({
            delay: wait + fluid.between(0, 1.8),
            radius: heavy ? drop : drop * 0.8,
            rate: heavy ? fluid.between(26, 48) : fluid.between(10, 22),
            seconds: heavy ? fluid.between(1.2, 2.8) : fluid.between(0.6, 1.8),
            spread: heavy ? 5 : 2.5,
            x,
            y: y - 3,
          });
          index += fluid.between(5, 15) / live.current.amount;
        }
        play();
      }
    };
    restart.current = () => begin();

    /** A wider area has new top edge on either side. Blood comes from it too. */
    const pourSides = (width: number) => {
      const left = Math.max(0, poured.left);
      const right = Math.min(width, poured.right);
      poured = { left, right };
      if (left > POUR_STRIP) {
        fluid.pour(0, left, live.current.amount, now);
        poured.left = 0;
      }
      if (width - right > POUR_STRIP) {
        fluid.pour(right, width, live.current.amount, now);
        poured.right = width;
      }
      if (poured.left !== left || poured.right !== right) {
        play();
      }
    };

    const size = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!(width && height) || lost) {
        return;
      }
      // Same backing size as attachDrawableSource, which shares this canvas.
      const ratio = Math.min(
        window.devicePixelRatio,
        2,
        LONGEST_SIDE / Math.max(width, height),
      );
      const w = Math.max(1, Math.round(width * ratio));
      const h = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const before = anchor;
      const next = findAnchor();
      // Blood is stuck to the content, so it goes wherever that went.
      const same = before && before.element === next.element;
      const move = before && {
        x: same ? next.x - before.x : 0,
        y: same ? next.y - before.y : 0,
      };
      // Lettering that changed size or wrapped has a new outline to drip from.
      const reflowed =
        mode === "type" &&
        before !== null &&
        Math.abs(next.width - before.width) +
          Math.abs(next.height - before.height) >
          1;
      // Content can also move inside an area that keeps its size.
      const slid = move !== null && Math.hypot(move.x, move.y) >= 0.5;
      const resized = film.resize(move ?? undefined, slid);
      measure();
      if (!(resized || reflowed)) {
        if (!same) {
          anchor = next;
        }
        return;
      }
      anchor = next;
      if (move && !reflowed) {
        fluid.shift(move.x, move.y);
        moveStamps(shown, move.x, move.y);
        for (const stamps of settled ? [settled.body, settled.track] : []) {
          moveStamps(stamps, move.x, move.y);
        }
        if (held) {
          held.x += move.x;
          held.y += move.y;
        }
        poured = {
          left: poured.left + move.x,
          right: poured.right + move.x,
        };
      } else {
        fluid.clear();
        film.clear();
        settled = null;
        shown = [];
        // The next capture says where the lettering is now.
        started = false;
      }
      cursor = null;
      fluid.resize(width, height);
      if (mode === "flow") {
        if (started) {
          pourSides(width);
        } else {
          begin();
        }
      }
      // A new size blanks the canvas. Paint now rather than flash.
      if (stained || filledAt >= 0) {
        render({ body: [], brush: [], live: shown, track: [] });
      }
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    // Without HTML in Canvas nothing is captured, but content still moves.
    const slides = new MutationObserver(size);
    slides.observe(content, {
      attributeFilter: ["class"],
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    content.addEventListener("load", size, true);

    const release = attachDrawableSource(
      content,
      canvas,
      (image) => {
        size();
        film.upload(image);
        if (mode === "type") {
          points = findDrips(image, canvas.clientWidth, canvas.clientHeight);
          if (!started) {
            begin(filledAt >= 0);
          }
        }
        if ((started || stained) && !(frame || reduced)) {
          frame = requestAnimationFrame(tick);
        } else if (reduced && mode === "type") {
          play();
        }
      },
      () => film.forget(),
      mode === "type",
      LONGEST_SIDE,
    );

    const hit = (x: number, y: number) => {
      measure();
      const { amount: force } = live.current;
      if (mode === "splatter") {
        fluid.splat(x, y, force, now);
      } else if (mode === "type") {
        const near = points
          .filter((point) => Math.abs(point.x - x) < 34)
          .sort((a, b) => fluid.slick(b.x, b.y) - fluid.slick(a.x, a.y))
          .slice(0, 3);
        for (const point of near) {
          fluid.open({
            delay: fluid.between(0, 0.3),
            rate: fluid.between(30, 60),
            seconds: fluid.between(0.5, 1.4),
            x: point.x,
            y: point.y - 3,
          });
        }
      }
      play();
    };
    const locate = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const press = (event: PointerEvent) => {
      if (event.button !== 0 || live.current.paused) {
        return;
      }
      const { x, y } = locate(event);
      hit(x, y);
      if (mode === "splatter" && !reduced) {
        held = { seconds: 0, x, y };
      }
    };
    const letGo = () => {
      held = null;
    };
    const drag = (event: PointerEvent) => {
      const next = locate(event);
      const from = cursor;
      cursor = next;
      if (held) {
        held.x = next.x;
        held.y = next.y;
        return;
      }
      if (!(from && stained) || reduced || live.current.paused || lost) {
        return;
      }
      // Short segments keep the streaks smooth around a curve.
      const distance = Math.hypot(next.x - from.x, next.y - from.y);
      const parts = Math.min(24, Math.ceil(distance / 12));
      for (let i = 0; i < parts; i++) {
        fluid.spread(
          from.x + ((next.x - from.x) * i) / parts,
          from.y + ((next.y - from.y) * i) / parts,
          from.x + ((next.x - from.x) * (i + 1)) / parts,
          from.y + ((next.y - from.y) * (i + 1)) / parts,
          now,
        );
      }
      if (!frame && parts) {
        frame = requestAnimationFrame(tick);
      }
    };
    const leave = () => {
      held = null;
      cursor = null;
    };
    // Enter and Space reach a control as a click without a pointer.
    const activate = (event: MouseEvent) => {
      if (
        event.detail !== 0 ||
        live.current.paused ||
        !(event.target instanceof Element)
      ) {
        return;
      }
      const box = canvas.getBoundingClientRect();
      const rect = event.target.getBoundingClientRect();
      hit(
        rect.left + rect.width / 2 - box.left,
        rect.top + rect.height / 2 - box.top,
      );
    };
    host.addEventListener("pointermove", drag);
    host.addEventListener("pointerleave", leave);
    window.addEventListener("pointerup", letGo);
    window.addEventListener("pointercancel", leave);
    if (mode !== "flow") {
      host.addEventListener("pointerdown", press);
      host.addEventListener("click", activate);
    }
    const seen = new IntersectionObserver((entries) => {
      visible = entries.at(-1)?.isIntersecting ?? true;
      const active = started || stained || !fluid.idle;
      if (visible && active && !frame && !reduced && busy()) {
        frame = requestAnimationFrame(tick);
      }
    });
    seen.observe(canvas);
    const lose = () => {
      lost = true;
      cancelAnimationFrame(frame);
      canvas.style.visibility = "hidden";
    };
    canvas.addEventListener("webglcontextlost", lose);
    return () => {
      restart.current = null;
      wake.current = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      resize.disconnect();
      slides.disconnect();
      content.removeEventListener("load", size, true);
      seen.disconnect();
      release?.();
      host.removeEventListener("pointermove", drag);
      host.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerup", letGo);
      window.removeEventListener("pointercancel", leave);
      host.removeEventListener("pointerdown", press);
      host.removeEventListener("click", activate);
      canvas.removeEventListener("webglcontextlost", lose);
      film.dispose();
    };
  }, [mode, reduced]);

  useEffect(() => {
    if (replay !== undefined) {
      restart.current?.();
    }
  }, [replay]);
  return { output, source };
};
