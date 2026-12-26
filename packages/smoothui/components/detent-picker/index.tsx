"use client";
import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SPRING_SNAPPY } from "../../lib/animation";

export interface DetentPickerOption {
  icon?: ReactNode;
  id?: string;
  label: string;
}
export type DetentPickerProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange"
> & {
  options: readonly (string | DetentPickerOption)[];
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
};

const ROW = 35;
const labelOf = (item: string | DetentPickerOption | undefined) =>
  typeof item === "string" ? item : item?.label;
function PickerFace({
  option,
  index,
  position,
}: {
  option: string | DetentPickerOption;
  index: number;
  position: MotionValue<number>;
}) {
  const offset = useTransform(position, (value) =>
    Math.max(-3.2, Math.min(3.2, index - value)),
  );
  const y = useTransform(offset, (x) => Math.sin(x * 0.43) * 89);
  const rotateX = useTransform(offset, (x) => -x * 26);
  const scale = useTransform(
    offset,
    (x) => 1 - Math.min(0.28, Math.abs(x) * 0.075),
  );
  const opacity = useTransform(offset, (x) =>
    Math.max(0, Math.min(1 - Math.abs(x) * 0.14, 3 - Math.abs(x))),
  );
  return (
    <motion.div
      className="absolute inset-x-0 top-[calc(50%-1.125rem)] flex h-9 items-center justify-center gap-2 whitespace-nowrap px-2 font-medium text-foreground text-sm tracking-tight [&_svg]:size-4"
      style={{ opacity, rotateX, scale, y }}
    >
      {typeof option === "string" ? null : option.icon}
      {labelOf(option)}
    </motion.div>
  );
}

export default function DetentPicker({
  options,
  value,
  defaultValue = 0,
  onChange,
  className,
  ...props
}: DetentPickerProps) {
  const reduced = useReducedMotion();
  const [internal, setInternal] = useState(defaultValue);
  const cap = options.length - 1;
  const bound = (index: number) => Math.max(0, Math.min(cap, index));
  const selected = bound(value ?? internal);
  const position = useMotionValue(selected);
  const travel = useSpring(position, SPRING_SNAPPY);
  const gesture = useRef<{ id: number; start: number; origin: number } | null>(
    null,
  );
  const lastWheel = useRef(Number.NEGATIVE_INFINITY);
  useLayoutEffect(() => {
    if (gesture.current) {
      return;
    }
    position.set(selected);
    if (reduced) {
      travel.jump(selected);
    }
  }, [position, reduced, selected, travel]);
  function to(index: number) {
    const next = bound(Math.round(index));
    const visual = value === undefined ? next : selected;
    position.set(visual);
    if (reduced) {
      travel.jump(visual);
    }
    if (next !== selected) {
      setInternal(next);
      onChange?.(next);
    }
  }
  function cancel() {
    if (!gesture.current) {
      return;
    }
    gesture.current = null;
    position.set(selected);
    if (reduced) {
      travel.jump(selected);
    }
  }
  if (!options.length) {
    return null;
  }
  return (
    <div
      {...props}
      className={cn(
        "relative h-48 w-44 select-none overflow-hidden rounded-xl focus-within:ring-ring/80 has-focus-visible:ring-[3px]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-1/2 h-9 -translate-y-1/2 rounded-lg bg-primary"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [perspective:420px]"
      >
        {options.map((option, index) => (
          <PickerFace
            index={index}
            key={
              typeof option === "string"
                ? `${option}-${index}`
                : (option.id ?? `${option.label}-${index}`)
            }
            option={option}
            position={reduced ? position : travel}
          />
        ))}
      </div>
      <input
        aria-label={props["aria-label"] ?? "Model"}
        aria-valuetext={labelOf(options[selected])}
        className="absolute inset-0 size-full cursor-ns-resize touch-none opacity-0"
        min={0}
        max={Math.max(0, cap)}
        type="range"
        value={selected}
        style={{ writingMode: "vertical-lr" }}
        onChange={(event) => to(event.currentTarget.valueAsNumber)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
            return;
          }
          event.preventDefault();
          to(selected + (event.key === "ArrowUp" ? -1 : 1));
        }}
        onLostPointerCapture={cancel}
        onPointerCancel={cancel}
        onPointerDown={(event) => {
          if (event.button !== 0) {
            return;
          }
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          gesture.current = {
            id: event.pointerId,
            origin: selected,
            start: event.clientY,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const drag = gesture.current;
          if (!drag || drag.id !== event.pointerId) {
            return;
          }
          position.set(bound(drag.origin + (drag.start - event.clientY) / ROW));
        }}
        onPointerUp={(event) => {
          const drag = gesture.current;
          if (!drag || drag.id !== event.pointerId) {
            return;
          }
          gesture.current = null;
          const distance = drag.start - event.clientY;
          const box = event.currentTarget.getBoundingClientRect();
          to(
            Math.abs(distance) > 5
              ? drag.origin + distance / ROW
              : drag.origin + (event.clientY - box.top - box.height / 2) / ROW,
          );
        }}
        onWheel={(event) => {
          if (
            document.activeElement !== event.currentTarget ||
            event.timeStamp - lastWheel.current <= 140 ||
            Math.abs(event.deltaY) < 4
          ) {
            return;
          }
          lastWheel.current = event.timeStamp;
          to(selected + Math.sign(event.deltaY));
        }}
      />
    </div>
  );
}
