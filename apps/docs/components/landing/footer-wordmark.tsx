"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { useEffect, useRef } from "react";

const WORDMARK = "SmoothUI";
const INTERACTION_RADIUS = 88;
const MAX_PIXEL_RATIO = 1.75;

interface Particle {
  dx: number;
  dy: number;
  radius: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

export function FooterWordmark({ wide = false }: { wide?: boolean } = {}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const mark = markRef.current;
    const canvas = canvasRef.current;
    if (!(host && mark && canvas)) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const stencil = document.createElement("canvas");
    const mask = stencil.getContext("2d", { willReadFrequently: true });
    if (!(ctx && mask)) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let disposed = false;
    let frame = 0;
    let width = 0;
    let height = 0;
    let lastSize = "";
    let ink = "";
    let accent = "";
    let hovering = false;
    let mouseX = 0;
    let mouseY = 0;
    let particles: Particle[] = [];

    function paint() {
      if (!(ctx && visible)) {
        return;
      }
      ctx.clearRect(0, 0, width, height);
      let moving = false;
      const paintGroup = (highlight: boolean) => {
        ctx.beginPath();
        for (const point of particles) {
          const lit = point.dx ** 2 + point.dy ** 2 > 6;
          if (lit === highlight) {
            const x = point.x + point.dx;
            const y = point.y + point.dy;
            ctx.moveTo(x + point.radius, y);
            ctx.arc(x, y, point.radius, 0, Math.PI * 2);
          }
        }
        ctx.fillStyle = highlight ? accent : ink;
        ctx.globalAlpha = highlight ? 0.72 : 0.46;
        ctx.fill();
      };
      for (const point of particles) {
        const dx = point.x + point.dx - mouseX;
        const dy = point.y + point.dy - mouseY;
        const distance = Math.hypot(dx, dy);
        const pressure =
          hovering && !reduced.matches
            ? Math.max(0, 1 - distance / INTERACTION_RADIUS)
            : 0;
        const force = (pressure * pressure * 3.9) / Math.max(distance, 1);
        point.vx = (point.vx + dx * force - point.dx * 0.062) * 0.76;
        point.vy = (point.vy + dy * force - point.dy * 0.062) * 0.76;
        point.dx += point.vx;
        point.dy += point.vy;
        moving ||=
          pressure > 0.01 || Math.abs(point.dx) + Math.abs(point.dy) > 0.08;
      }
      paintGroup(false);
      paintGroup(true);
      host?.setAttribute("data-ready", "true");
      if (moving) {
        wake();
      }
    }

    function wake() {
      if (!frame && visible && document.visibilityState === "visible") {
        frame = requestAnimationFrame(() => {
          frame = 0;
          paint();
        });
      }
    }

    const refreshPalette = () => {
      const tokens = getComputedStyle(host);
      ink = tokens.getPropertyValue("--color-foreground").trim();
      accent = tokens.getPropertyValue("--color-brand").trim();
      wake();
    };

    const rebuild = () => {
      if (!visible || disposed) {
        return;
      }
      width = Math.round(host.clientWidth);
      height = Math.round(host.clientHeight);
      const style = getComputedStyle(mark);
      const fontSize = Number.parseFloat(style.fontSize);
      if (!(width && height && fontSize)) {
        return;
      }
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const size = [width, height, style.fontFamily, fontSize, ratio].join(":");
      if (size === lastSize) {
        return;
      }
      const font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      lastSize = size;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      stencil.width = width;
      stencil.height = height;
      mask.font = font;
      mask.letterSpacing = style.letterSpacing;
      mask.textAlign = "center";
      const metrics = mask.measureText(WORDMARK);
      mask.fillText(
        WORDMARK,
        width / 2,
        (height +
          metrics.actualBoundingBoxAscent -
          metrics.actualBoundingBoxDescent) /
          2,
      );

      const { data } = mask.getImageData(0, 0, width, height);
      const interval = Math.max(2.4, fontSize / 43);
      const dots: Particle[] = [];
      for (let y = interval / 2; y < height; y += interval) {
        const stagger = Math.floor(y / interval) % 2 ? interval / 2 : 0;
        for (let x = interval / 2 + stagger; x < width; x += interval) {
          const offset = (Math.floor(y) * width + Math.floor(x)) * 4;
          if (data[offset + 3] < 130) {
            continue;
          }
          dots.push({
            dx: 0,
            dy: 0,
            radius: interval * 0.34,
            vx: 0,
            vy: 0,
            x,
            y,
          });
        }
      }
      particles = dots;
      if (dots.length) {
        refreshPalette();
      }
    };

    const resize = new ResizeObserver(rebuild);
    resize.observe(host);
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        rebuild();
        wake();
      } else {
        hovering = false;
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    observer.observe(host);
    const themeObserver = new MutationObserver(refreshPalette);
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["class", "style"],
      attributes: true,
    });
    document.fonts.ready.then(() => {
      lastSize = "";
      rebuild();
    });

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reduced.matches) {
        return;
      }
      const rect = host.getBoundingClientRect();
      mouseX = event.clientX - rect.left;
      mouseY = event.clientY - rect.top;
      hovering = true;
      wake();
    };
    const leave = () => {
      hovering = false;
      wake();
    };
    const updateMotion = () => {
      hovering = false;
      if (reduced.matches) {
        for (const point of particles) {
          point.dx = 0;
          point.dy = 0;
          point.vx = 0;
          point.vy = 0;
        }
      }
      wake();
    };
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    reduced.addEventListener("change", updateMotion);

    return () => {
      disposed = true;
      visible = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      themeObserver.disconnect();
      reduced.removeEventListener("change", updateMotion);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeAttribute("data-ready");
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative z-10 mx-auto w-full select-none overflow-hidden",
        !wide && "max-w-7xl",
      )}
      data-footer-wordmark
      ref={hostRef}
    >
      <p
        className={cn(
          "text-center font-allo-wordmark text-foreground/20 leading-none [[data-ready=true]>&]:text-transparent",
          wide
            ? "text-[clamp(2.8rem,20.5vw,25rem)]"
            : "text-[clamp(2.8rem,15.2vw,12rem)]",
        )}
        ref={markRef}
      >
        {WORDMARK}
      </p>
      <canvas
        className="pointer-events-none absolute inset-0 size-full"
        ref={canvasRef}
      />
    </div>
  );
}
