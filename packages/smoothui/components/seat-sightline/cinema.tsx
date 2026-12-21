"use client";

import { useEffect, useRef } from "react";
import { createArtwork, type Pair, paintAuditorium } from "./auditorium";
import type { mountAuditorium } from "./cinema-3d";

interface SceneSignal {
  get: () => number;
  on: (event: "change", draw: () => void) => () => void;
}

interface CinemaProps {
  camera: SceneSignal;
  look: SceneSignal;
  selection: Pair;
  title: string;
}

const makeCanvas = (name: string) => {
  const canvas = document.createElement("canvas");
  canvas.className = "block size-full";
  canvas.dataset.cinemaRenderer = name;
  return canvas;
};

export function Cinema({ camera, look, title, selection }: CinemaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pair = useRef(selection);
  useEffect(() => {
    pair.current = selection;
  }, [selection]);

  useEffect(() => {
    const host = ref.current;
    if (!host) {
      return;
    }
    const inkScope = getComputedStyle(host);
    const colors = {
      amber: inkScope.getPropertyValue("--color-warning").trim(),
      green: inkScope.getPropertyValue("--color-success").trim(),
      ink: inkScope.getPropertyValue("--color-on-brand").trim(),
      pink: inkScope.getPropertyValue("--color-brand").trim(),
    };
    const artwork = createArtwork(title, colors);
    const fallback = makeCanvas("canvas2d");
    const context = fallback.getContext("2d");
    host.append(fallback);

    let active = true;
    let attempted = false;
    let frame = 0;
    let gpuCanvas: HTMLCanvasElement | null = null;
    let gpu: ReturnType<typeof mountAuditorium> = null;

    const draw = () => {
      if (frame) {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = 0;
        const t = camera.get();
        const { clientWidth: w, clientHeight: h } = host;
        if (!(w && h && t > 0)) {
          return;
        }
        if (!attempted) {
          attempted = true;
          import("./cinema-3d")
            .then(({ mountAuditorium: mount }) => {
              if (!active) {
                return;
              }
              gpuCanvas = makeCanvas("webgl");
              gpu = mount(gpuCanvas, artwork, colors);
              gpuCanvas.addEventListener("webglcontextlost", onContextLost);
              draw();
            })
            .catch(() => {
              gpu = null;
            });
        }
        const pixelRatio = Math.min(1.75, window.devicePixelRatio || 1);
        if (gpu && gpuCanvas) {
          gpu.render(w, h, pixelRatio, t, look.get(), pair.current);
          if (!gpuCanvas.isConnected) {
            host.replaceChildren(gpuCanvas);
          }
          return;
        }
        if (context) {
          const width = Math.round(w * pixelRatio);
          const height = Math.round(h * pixelRatio);
          if (fallback.width !== width || fallback.height !== height) {
            fallback.width = width;
            fallback.height = height;
          }
          context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
          paintAuditorium(
            context,
            w,
            h,
            t,
            look.get(),
            pair.current,
            colors,
            artwork,
          );
        }
      });
    };
    function onContextLost() {
      const lost = gpu;
      gpu = null;
      gpuCanvas?.removeEventListener("webglcontextlost", onContextLost);
      lost?.dispose();
      host?.replaceChildren(fallback);
      draw();
    }

    const stopCamera = camera.on("change", draw);
    const stopLook = look.on("change", draw);
    const resize = new ResizeObserver(draw);
    resize.observe(host);
    draw();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      stopCamera();
      stopLook();
      resize.disconnect();
      gpuCanvas?.removeEventListener("webglcontextlost", onContextLost);
      gpu?.dispose();
      host.replaceChildren();
    };
  }, [camera, look, title]);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      ref={ref}
    />
  );
}
