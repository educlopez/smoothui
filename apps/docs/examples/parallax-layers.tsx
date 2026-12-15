"use client";

import ParallaxLayers, {
  type ParallaxLayer,
} from "@repo/smoothui/components/parallax-layers";
import { useId, useRef } from "react";

export const fullCanvas = true;

const PHOTO = "/examples/parallax/yosemite-tunnel-view.webp";
// Registered to the same 740 × 495 photograph. The ridge follows the granite
// and sky boundary; the soft foreground cut follows the tree-covered slopes.
const RIDGE =
  "M0 148 24 147 50 152 72 146 99 146 111 149 130 153 157 164 177 175 205 183 209 260 219 263 227 276 238 283 243 305 258 323 269 307 287 318 303 297 315 296 324 274 335 281 340 290 354 284 363 280 380 271 403 268 428 260 441 255 453 249 475 257 487 250 498 228 509 207 524 211 538 217 552 221 563 221 565 205 576 208 594 217 613 225 626 232 638 223 655 221 669 222 683 215 699 213 711 208 730 207 740 200V540H0Z";
const FOREST =
  "M-35 190C43 241 83 274 135 329C171 369 202 394 239 413C294 444 352 426 394 415C451 401 495 407 539 381C591 350 647 298 775 276V540H-35Z";

function PhotoPlane({ shape }: { shape: "forest" | "mountains" | "sky" }) {
  const id = useId();
  const forest = shape === "forest";
  const cut = shape !== "sky";
  return (
    <svg
      aria-hidden="true"
      className={
        cut
          ? "absolute -inset-[9%] size-[118%] motion-reduce:hidden"
          : "absolute -inset-[9%] size-[118%]"
      }
      preserveAspectRatio="xMidYMid slice"
      style={shape === "mountains" ? { translate: "0 -17px" } : undefined}
      viewBox="0 0 740 495"
    >
      {cut && (
        <defs>
          {forest ? (
            <mask
              id={id}
              x="0"
              y="0"
              width="740"
              height="495"
              maskUnits="userSpaceOnUse"
            >
              <path d={FOREST} fill="white" style={{ filter: "blur(9px)" }} />
            </mask>
          ) : (
            <clipPath id={id}>
              <path d={RIDGE} />
            </clipPath>
          )}
        </defs>
      )}
      <image
        clipPath={shape === "mountains" ? `url(#${id})` : undefined}
        height="495"
        href={PHOTO}
        mask={forest ? `url(#${id})` : undefined}
        preserveAspectRatio="none"
        width="740"
      />
    </svg>
  );
}

const LAYERS: ParallaxLayer[] = [
  { content: <PhotoPlane shape="sky" />, depth: 0.06, id: "sky" },
  { content: <PhotoPlane shape="mountains" />, depth: 0.37, id: "mountains" },
  { content: <PhotoPlane shape="forest" />, depth: 1, id: "forest" },
];

export default function ParallaxLayersDemo() {
  const scroll = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  return (
    <section
      aria-label="Yosemite Valley photographed from Tunnel View"
      className="focus-ring relative in-[#poster-root]:mx-auto h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 min-h-72 w-full in-[#poster-root]:max-w-xl overflow-y-auto overscroll-contain outline-none focus-visible:ring-inset"
      ref={scroll}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the landscape scene has a native scroll gesture.
      tabIndex={0}
    >
      <div className="relative h-[165%]" ref={track}>
        <ParallaxLayers
          className="sticky top-0 h-[60.61%] overflow-hidden bg-muted"
          container={scroll}
          layers={LAYERS}
          offset={["start start", "end end"]}
          pointerParallax
          range={32}
          track={track}
        />
      </div>
    </section>
  );
}
