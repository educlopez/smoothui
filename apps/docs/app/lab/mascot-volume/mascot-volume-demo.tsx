"use client";

import {
  COFFEE_OUTFITS,
  HOLIDAY_OUTFITS,
  type Outfit,
  resolveOutfit,
} from "@docs/components/mascot/costumes";
import { MATERIALS } from "@docs/components/mascot/materials";
import {
  CENTER,
  normalizeAim,
  useMascotPose,
} from "@docs/components/mascot/use-mascot-pose";
import { RotateCcw } from "lucide-react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { VolumeMark } from "./volume-mark";
import "./picker.css";

const numbers = ["1", "2", "3"];

export function MascotVolumeDemo({
  initialMaterial,
  initialOutfit,
}: {
  initialMaterial: number;
  initialOutfit: Outfit;
}) {
  const [selected, setSelected] = useState(initialMaterial);
  const [replay, setReplay] = useState(false);
  const [aim, setAim] = useState(CENTER);
  const [compactHover, setCompactHover] = useState(false);
  const [outfit, setOutfit] = useState(initialOutfit);
  const [inspectedAngle, setInspectedAngle] = useState(0);
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const ready = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const material = MATERIALS[selected];
  const sharedMotion = useMascotPose(false, false, aim);

  function chooseOutfit(value: string) {
    const next = resolveOutfit(value);
    setOutfit(next);
    const url = new URL(window.location.href);
    url.searchParams.set("outfit", next);
    window.history.replaceState(window.history.state, "", url);
  }

  function aimTogether(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType === "touch" ||
      !matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setAim(
      normalizeAim(
        (event.clientX - rect.left - rect.width / 2) /
          Math.min(235, rect.width / 2),
        (2 * (event.clientY - rect.top)) / rect.height - 1,
      ),
    );
  }

  const choose = useCallback((index: number) => {
    setSelected(index);
    setReplay(false);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(index + 1));
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const replayTurn = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setReplay(true);
    timer.current = setTimeout(() => setReplay(false), 880);
  }, []);

  useLayoutEffect(() => {
    const picker = nav.current;
    const bar = highlight.current;
    const button =
      picker?.querySelectorAll<HTMLButtonElement>(".proto-picker-item")[
        selected
      ];
    if (!(picker && bar && button)) {
      return;
    }
    function position() {
      if (!(bar && button)) {
        return;
      }
      bar.style.width = `${button.offsetWidth}px`;
      bar.style.transform = `translateX(${button.offsetLeft}px)`;
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(picker);
    const frame = requestAnimationFrame(() => {
      if (!ready.current) {
        picker.dataset.ready = "";
        ready.current = true;
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [selected]);

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            "input, textarea, select, [contenteditable=true]",
          ))
      ) {
        return;
      }
      const index = numbers.indexOf(event.key);
      if (index >= 0) {
        choose(index);
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const direction = event.key === "ArrowRight" ? 1 : -1;
        choose((selected + direction + MATERIALS.length) % MATERIALS.length);
      } else if (event.key.toLowerCase() === "r") {
        replayTurn();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [choose, replayTurn, selected]);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  return (
    <>
      <label className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span className="font-medium">Costume</span>
        <select
          className="focus-ring min-h-10 max-w-full rounded-lg border border-input bg-card px-3 text-base text-foreground outline-none sm:text-sm"
          onChange={(event) => chooseOutfit(event.currentTarget.value)}
          value={outfit}
        >
          <option value="bare">No costume</option>
          <optgroup label="Christmas">
            {HOLIDAY_OUTFITS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Coffee menu">
            {COFFEE_OUTFITS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <label className="mb-4 flex min-h-10 items-center gap-3 text-sm">
        <span className="font-medium">Inspect rotation</span>
        <input
          aria-valuetext={
            inspectedAngle ? `${inspectedAngle} degrees` : "Follow pointer"
          }
          className="focus-ring h-8 w-28 rounded-md accent-foreground outline-none sm:w-40"
          max={360}
          min={0}
          onChange={(event) =>
            setInspectedAngle(event.currentTarget.valueAsNumber)
          }
          step={5}
          type="range"
          value={inspectedAngle}
        />
        <span
          aria-hidden="true"
          className="text-muted-foreground text-xs tabular-nums"
        >
          {inspectedAngle ? `${inspectedAngle}°` : "Auto"}
        </span>
      </label>
      <section aria-label="Mascot preview">
        <figure className="min-w-0 overflow-hidden rounded-2xl border border-border">
          <figcaption className="flex items-center justify-between gap-2 border-border border-b px-3 py-1">
            <div
              className="flex items-center gap-1"
              onPointerEnter={(event) => {
                if (
                  event.pointerType !== "touch" &&
                  matchMedia("(hover: hover) and (pointer: fine)").matches
                ) {
                  setCompactHover(true);
                }
              }}
              onPointerLeave={() => setCompactHover(false)}
            >
              <VolumeMark
                key={`navbar-${selected}`}
                material={material}
                outfit={outfit}
                replay={replay || compactHover}
                small
              />
              <span className="font-semibold text-sm">SmoothUI</span>
            </div>
            <span className="text-muted-foreground text-xs">
              {material.name}
            </span>
          </figcaption>
          <div
            onPointerMove={aimTogether}
            onPointerLeave={() => setAim(CENTER)}
          >
            <VolumeMark
              key={`study-${selected}`}
              inspectedAngle={inspectedAngle}
              material={material}
              outfit={outfit}
              sharedMotion={sharedMotion}
            />
          </div>
        </figure>
      </section>
      <nav aria-label="Prototype variants" className="proto-picker" ref={nav}>
        <span
          aria-hidden="true"
          className="proto-picker-highlight"
          ref={highlight}
        />
        {MATERIALS.map(({ name }, index) => (
          <button
            aria-current={index === selected ? true : undefined}
            className="proto-picker-item"
            data-active={index === selected ? "" : undefined}
            key={name}
            onClick={() => choose(index)}
            type="button"
          >
            {name}
          </button>
        ))}
        <span aria-hidden="true" className="proto-picker-divider" />
        <button
          aria-label="Replay animation (R)"
          className="proto-picker-item proto-picker-replay"
          onClick={replayTurn}
          type="button"
        >
          <RotateCcw aria-hidden="true" size={14} />
        </button>
      </nav>
    </>
  );
}
