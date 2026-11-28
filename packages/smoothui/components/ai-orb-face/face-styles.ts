export const FACE_STYLES = `
.sui-agent-orb-face,
.sui-agent-orb-face-acting {
  position: relative;
  display: inline-grid;
  width: fit-content;
}
.sui-agent-orb-face {
  line-height: 0;
  isolation: isolate;
}
.sui-agent-orb {
  --sui-agent-orb-speed: 16s;
  --sui-agent-orb-halo: oklch(72% 0.2 350 / 0.28);
  position: relative;
  display: block;
  width: var(--sui-agent-orb-size);
  height: var(--sui-agent-orb-size);
  border-radius: 9999px;
  box-shadow: 0 0 calc(var(--sui-agent-orb-size) * 0.22) var(--sui-agent-orb-halo);
  transition: box-shadow 400ms ease-out;
}
.sui-agent-orb-body {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: oklch(72% 0.09 350);
  border-radius: 9999px;
  box-shadow:
    inset 0 0 0 1px oklch(100% 0 0 / 0.16),
    inset 0 calc(var(--sui-agent-orb-size) * -0.06) calc(var(--sui-agent-orb-size) * 0.12)
    oklch(30% 0.1 350 / 0.35);
  isolation: isolate;
  clip-path: circle(50% at 50% 50%);
  transform: translateZ(0);
}
.sui-agent-orb[data-motion="speaking"] {
  --sui-agent-orb-speed: 7s;
  --sui-agent-orb-halo: oklch(74% 0.2 350 / 0.4);
}
.sui-agent-orb[data-motion="thinking"] {
  --sui-agent-orb-speed: 2.8s;
  --sui-agent-orb-halo: oklch(68% 0.16 338 / 0.38);
}
.sui-agent-orb-layer {
  position: absolute;
  inset: -30%;
  border-radius: 9999px;
  filter: blur(calc(var(--sui-agent-orb-size) * 0.09));
}
.sui-agent-orb-layer-1 {
  background: conic-gradient(
    from 20deg,
    oklch(62% 0.23 350),
    transparent 28%,
    oklch(72% 0.2 350) 48%,
    transparent 72%,
    oklch(62% 0.23 350)
  );
}
.sui-agent-orb-layer-2 {
  background: conic-gradient(
    from 200deg,
    oklch(65% 0.15 325 / 0.85),
    transparent 30%,
    oklch(70% 0.2 354) 55%,
    transparent 80%
  );
  mix-blend-mode: soft-light;
}
.sui-agent-orb-layer-3 {
  inset: 10%;
  background: radial-gradient(
    circle at 45% 60%,
    oklch(80% 0.15 350 / 0.9),
    transparent 60%
  );
}
.sui-agent-orb-sheen {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 32% 24%,
    oklch(100% 0 0 / 0.45),
    transparent 42%
  );
  border-radius: 9999px;
}
.sui-agent-orb-face-eyes {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: oklch(97% 0.02 350);
  pointer-events: none;
  filter: drop-shadow(0 1px 2px oklch(25% 0.08 340 / 0.68))
    drop-shadow(0 0 3px oklch(95% 0.03 350 / 0.28));
}
.sui-agent-orb-face[data-pose="listening"] .sui-agent-orb-face-eyes {
  color: oklch(98% 0.02 344);
}
.sui-agent-orb-face-gaze {
  transform: translate(var(--gaze-x, 0%), var(--gaze-y, 0%));
  transform-origin: 50% 48%;
  transform-box: view-box;
}
.sui-agent-orb-face-gaze g {
  transition: transform 220ms ease-out;
}
.sui-agent-orb-face-gaze rect {
  transition:
    y 220ms ease-out,
    height 220ms ease-out,
    x 220ms ease-out;
}
.sui-agent-orb-cue {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: calc(100% - 10px);
  z-index: 1;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--color-foreground);
  pointer-events: none;
  background: var(--color-popover);
  border-radius: 8px;
  box-shadow:
    0 0 0 1px oklch(0% 0 0 / 0.08),
    0 4px 12px oklch(0% 0 0 / 0.08);
}
.sui-agent-orb-cue::before {
  position: absolute;
  inset-block-end: 0;
  inset-inline-start: -4px;
  width: 10px;
  height: 8px;
  content: "";
  background: inherit;
  clip-path: polygon(31% 0, 100% 0, 100% 63%, 0 100%);
}
.sui-agent-orb-cue-wave {
  width: 64px;
  height: auto;
  aspect-ratio: 1.86;
}
.sui-agent-orb-cue-wave svg {
  width: 78%;
  height: 66%;
}
.sui-agent-orb-cue[data-tone="blocked"] {
  color: oklch(62% 0.2 30);
}
.sui-agent-orb-cue[data-tone="done"] {
  color: oklch(60% 0.15 150);
}
@media (prefers-reduced-motion: no-preference) {
  .sui-agent-orb-layer-1 {
    animation: sui-agent-orb-spin var(--sui-agent-orb-speed) linear infinite;
  }
  .sui-agent-orb-layer-2 {
    animation: sui-agent-orb-spin calc(var(--sui-agent-orb-speed) * 1.4) linear infinite reverse;
  }
  .sui-agent-orb[data-motion="thinking"] {
    animation: sui-agent-orb-breathe 1.4s ease-in-out infinite;
  }
  .sui-agent-orb-face-acting[data-pose="idle"] .sui-agent-orb-face-gaze {
    animation: sui-agent-orb-blink 6.8s ease-in-out infinite;
  }
  .sui-agent-orb-face-acting[data-pose="listening"] {
    animation: sui-agent-orb-attend 420ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sui-agent-orb-face-acting[data-pose="thinking"] {
    animation: sui-agent-orb-ponder 460ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sui-agent-orb-face-acting[data-pose="blocked"] {
    animation: sui-agent-orb-recoil 480ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sui-agent-orb-face-acting[data-pose="done"] {
    animation: sui-agent-orb-settle 510ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sui-agent-orb-cue {
    animation: sui-agent-orb-cue-in 210ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}
@keyframes sui-agent-orb-spin {
  to {
    rotate: 360deg;
  }
}
@keyframes sui-agent-orb-breathe {
  50% {
    scale: 1.035;
  }
}
@keyframes sui-agent-orb-blink {
  0%,
  43%,
  47%,
  100% {
    scale: 1 1;
  }
  45% {
    scale: 1 0.12;
  }
}
@keyframes sui-agent-orb-attend {
  38% {
    transform: translate(2%, -2%) rotate(7deg) scale(0.98, 1.04);
  }
}
@keyframes sui-agent-orb-ponder {
  38% {
    transform: rotate(-8deg) scale(0.98, 1.035);
  }
}
@keyframes sui-agent-orb-recoil {
  22% {
    transform: translate(-5%, -2%) rotate(-9deg) scale(1.02, 1.06);
  }
  55% {
    transform: translateX(1%) scale(1.06, 0.94);
  }
}
@keyframes sui-agent-orb-settle {
  25% {
    transform: translateY(2%) scale(1.08, 0.94);
  }
  57% {
    transform: translateY(-6%) scale(0.97, 1.05);
  }
}
@keyframes sui-agent-orb-cue-in {
  from {
    opacity: 0;
    transform: translate(-3px, 2px) scale(0.92);
  }
}
`;
