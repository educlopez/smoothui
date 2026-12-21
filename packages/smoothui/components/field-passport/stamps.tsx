"use client";

import { cn } from "@repo/smoothui-utils";
import { useId, useRef } from "react";
import Tooltip from "../tooltip";

export interface PassportStamp {
  details: string;
  label: string;
  mark?: string;
}

const FOILS = [
  "left-[3%] top-[12%] w-[51%] -rotate-[14deg] text-brand-ink dark:text-brand-secondary",
  "top-[24%] right-[4%] w-[43%] rotate-[15deg] text-blue-ink dark:text-blue-hover",
  "left-[10%] top-[44%] w-[48%] rotate-[10deg] text-destructive",
  "top-[52%] right-[2%] w-[49%] -rotate-[12deg] text-current/55",
  "bottom-[10%] left-[18%] w-[44%] -rotate-[20deg] text-green-ink dark:text-green",
] as const;

const RAYS = Array.from({ length: 18 }, (_, j) => j * 20);

function Ink({ index, mark }: { index: number; mark: string }) {
  const path = useId();
  return (
    <svg
      aria-hidden="true"
      className="block h-auto w-full opacity-85"
      fill="none"
      viewBox={index === 1 ? "0 0 160 148" : "0 0 160 99"}
    >
      {index === 0 || index === 3 ? (
        <>
          <defs>
            <path d="M25 51a55 22 0 0 1 110 0" id={path} />
          </defs>
          <ellipse
            cx="80"
            cy="50"
            rx="74"
            ry="38"
            stroke="currentColor"
            strokeWidth="2"
          />
          <ellipse
            cx="80"
            cy="50"
            rx="69"
            ry="33"
            stroke="currentColor"
            strokeDasharray="1 2"
          />
          <text fill="currentColor" fontSize="10" letterSpacing="2">
            <textPath href={`#${path}`} startOffset="50%" textAnchor="middle">
              {index === 0 ? "ENTRY CONTROL" : "FIELD SERVICE"}
            </textPath>
          </text>
          <path
            d="M31 55h15m68 0h15M48 68h64"
            opacity=".5"
            stroke="currentColor"
            strokeDasharray="2 2"
          />
          <text
            fill="currentColor"
            fontSize="16"
            fontWeight="700"
            textAnchor="middle"
            x="80"
            y="61"
          >
            {mark}
          </text>
        </>
      ) : null}
      {index === 1 ? (
        <>
          <defs>
            <path d="M19 76a61 61 0 0 1 122 0" id={path} />
          </defs>
          <text
            fill="currentColor"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1.8"
          >
            <textPath href={`#${path}`} startOffset="50%" textAnchor="middle">
              PASSPORT CONTROL
            </textPath>
          </text>
          {RAYS.map((angle) => (
            <path
              d="M77 26h6l-1 27h-4z"
              fill="currentColor"
              key={angle}
              opacity={angle > 60 && angle < 260 ? 0.72 : 0.38}
              transform={`rotate(${angle} 80 75)`}
            />
          ))}
          <circle
            cx="80"
            cy="75"
            r="52"
            stroke="currentColor"
            strokeDasharray="1 3"
          />
          <text
            fill="currentColor"
            fontSize="10"
            fontWeight="700"
            textAnchor="middle"
            x="80"
            y="79"
          >
            {mark}
          </text>
        </>
      ) : null}
      {index === 2 ? (
        <>
          <path d="M5 18h150v60H5z" stroke="currentColor" strokeWidth="2.4" />
          <path
            d="M9 33h142M9 64h142"
            stroke="currentColor"
            strokeDasharray="2 1"
          />
          <text
            fill="currentColor"
            fontSize="10"
            fontWeight="600"
            letterSpacing="1.3"
            textAnchor="middle"
            x="80"
            y="29"
          >
            TRANSIT AUTHORITY
          </text>
          <text
            fill="currentColor"
            fontSize="27"
            letterSpacing="3"
            textAnchor="middle"
            x="80"
            y="58"
          >
            {mark}
          </text>
          <text
            fill="currentColor"
            fontSize="8"
            textAnchor="middle"
            x="80"
            y="74"
          >
            CLEARED TO BOARD
          </text>
        </>
      ) : null}
      {index === 4 ? (
        <>
          <rect
            height="87"
            rx="20"
            stroke="currentColor"
            strokeWidth="3"
            width="104"
            x="28"
            y="6"
          />
          <rect
            height="77"
            rx="15"
            stroke="currentColor"
            strokeDasharray="1 2"
            width="94"
            x="33"
            y="11"
          />
          <path
            d="m66 55 15-24 13 24zm5 6h21"
            stroke="currentColor"
            strokeWidth="2"
          />
          <text
            fill="currentColor"
            fontSize="9"
            fontWeight="600"
            letterSpacing="1"
            textAnchor="middle"
            x="80"
            y="75"
          >
            {mark}
          </text>
        </>
      ) : null}
    </svg>
  );
}

export function Stamp({
  stamp,
  index,
  open,
  onOpenChange,
  onEscape,
}: {
  stamp: PassportStamp;
  index: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEscape: () => void;
}) {
  const touch = useRef(false);

  return (
    <div
      className={cn(
        "absolute z-10 font-mono focus-within:z-20 hover:z-20",
        FOILS[index],
      )}
    >
      <Tooltip
        content={stamp.details}
        delay={220}
        onOpenChange={(next) => {
          if (!touch.current) {
            onOpenChange(next);
          }
        }}
        open={open}
        sideOffset={7}
      >
        <button
          aria-label={stamp.label}
          className="focus-ring pointer-events-auto block min-h-10 w-full cursor-help rounded-sm outline-none"
          data-passport-stamp=""
          onClick={() => onOpenChange(touch.current ? !open : true)}
          onKeyDown={(event) => {
            touch.current = false;
            if (event.key === "Escape") {
              if (open) {
                onOpenChange(false);
              } else {
                onEscape();
              }
            }
          }}
          onPointerDown={(event) => {
            touch.current = event.pointerType === "touch";
          }}
          onPointerEnter={(event) => {
            touch.current = event.pointerType === "touch";
          }}
          type="button"
        >
          <Ink index={index} mark={stamp.mark ?? stamp.label} />
        </button>
      </Tooltip>
    </div>
  );
}
