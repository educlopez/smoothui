"use client";

import {
  createNamedropShader,
  createShader,
  playSweep,
  resolvePalette,
} from "glimm";
import { useEffect, useRef } from "react";

interface PrismProps {
  phase: "scan" | "reveal";
}

export const SCAN_MS = 1130;
export const RELEASE_MS = 560;

export function Prism({ phase }: PrismProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = host.current;
    if (!layer) {
      return;
    }
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      height: "100%",
      inset: "0",
      pointerEvents: "none",
      position: "absolute",
      width: "100%",
    });
    layer.append(canvas);
    const palette = resolvePalette(phase === "scan" ? "spectrum" : "prism");
    const layerOptions = { canvas, palette, waveSpeed: 0.66 };
    const cleanup = () => canvas.remove();

    if (phase === "scan") {
      const beam = createShader({
        ...layerOptions,
        bandTight: 17,
        brightness: 0.87,
        curve: 0.095,
        direction: "ttb",
        feather: 12,
        rippleAmount: 0.9,
        span: 0.92,
        swellAmount: 0.95,
        waveAmount: 0.18,
      });
      if (!beam) {
        return cleanup;
      }
      const sweep = playSweep(beam, {
        easing: "linear",
        outroMs: 65,
        peakAlpha: 0.85,
        sweepMs: SCAN_MS - 65,
      });
      return () => {
        sweep.cancel();
        beam.destroy();
        cleanup();
      };
    }

    const lens = createNamedropShader({
      ...layerOptions,
      cols: 56,
      rows: 56,
    });
    if (!lens) {
      return cleanup;
    }
    lens.setAnchor(0.5, 0.52);
    lens.setBrightness(0.82);
    lens.setIridescence(1.7);
    lens.setElevation(0.65);
    let frame = 0;
    let start: number | undefined;
    const animate = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / RELEASE_MS);
      const size = 10 + 94 * (1 - (1 - t) ** 2);
      const inner = Math.max(0, size - 26);
      canvas.style.maskImage = `radial-gradient(ellipse 52% 56% at 50% 48%, transparent ${inner}%, black ${size - 3}%, transparent ${size + 28}%)`;
      lens.setBulgeRadius(0.23 + t * 1.17);
      lens.setProgress(0.1 + t * 0.69);
      lens.setAlpha(Math.min(1, t * 12) * (1 - t) ** 0.78);
      if (t < 1) {
        frame = requestAnimationFrame(animate);
      }
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      lens.destroy();
      cleanup();
    };
  }, [phase]);

  return (
    <div
      aria-hidden="true"
      className={
        phase === "scan"
          ? "-translate-1/2 pointer-events-none absolute top-1/2 left-1/2 z-10 h-52 w-[62%]"
          : "pointer-events-none absolute inset-0 z-10"
      }
      data-receipt-prism={phase}
      ref={host}
    />
  );
}
