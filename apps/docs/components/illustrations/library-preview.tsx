"use client";
import { DURATION_INSTANT, EASE_OUT } from "@repo/smoothui/lib/animation";
import { cn } from "@repo/smoothui-utils";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import "./paper.css";

function pigments(id: string) {
  const paint = (name: string) => `url(#${id}-${name})`;
  return {
    accent: paint("accent"),
    foil: paint("foil"),
    grain: paint("grain"),
    graphite: paint("graphite"),
    paper: paint("paper"),
    shadow: paint("shadow"),
  };
}
interface ArtProps {
  active: boolean;
  paint: ReturnType<typeof pigments>;
}
const white = "var(--white)";
const edge = "var(--edge)";

function Controls({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-9 47 49)">
      <rect
        x="14"
        y="17"
        width="64"
        height="66"
        rx="12"
        fill={edge}
        filter={paint.shadow}
      />
      <rect
        x="14"
        y="14"
        width="64"
        height="66"
        rx="12"
        stroke={edge}
        fill={paint.paper}
      />
      <rect
        x="16"
        y="16"
        width="60"
        height="62"
        rx="10"
        stroke={white}
        fill="none"
      />
      {[30, 47, 64].map((y, i) => {
        const start = [40, 58, 34][i];
        const end = [57, 33, 49][i];
        return (
          <g key={y}>
            <path d={`M26 ${y + 1}h40`} stroke={white} strokeWidth="6" />
            <path d={`M26 ${y}h40`} stroke={edge} strokeWidth="5" />
            <g transform={`translate(26 ${y})`}>
              <motion.rect
                y="-2.5"
                height="5"
                width="40"
                rx="2.5"
                style={{ originX: 0 }}
                animate={{ scaleX: ((active ? end : start) - 26) / 40 }}
                fill={i === 1 ? paint.graphite : paint.accent}
              />
            </g>
            <motion.g
              animate={{ x: active ? end - start : 0 }}
              filter={paint.shadow}
            >
              <circle cx={start} cy={y + 1} r="7" fill={edge} />
              <circle cx={start} cy={y} r="7" fill={paint.foil} stroke={edge} />
              <circle
                cx={start}
                cy={y}
                r="5"
                stroke={white}
                fill={paint.paper}
              />
            </motion.g>
          </g>
        );
      })}
    </g>
  );
}

function ComponentKit({ active, paint }: ArtProps) {
  return (
    <>
      <motion.g
        animate={{ rotate: active ? 7 : -7, y: active ? -5 : 0 }}
        filter={paint.shadow}
      >
        <rect
          x="14"
          y="18"
          width="61"
          height="52"
          rx="9"
          fill={paint.graphite}
        />
        <rect x="14" y="18" width="61" height="52" rx="9" fill={paint.grain} />
        <path
          d="M25 29h14m-14 6h25"
          stroke={white}
          strokeWidth="2"
          opacity=".8"
        />
        <path
          d="M31 44l-6 6 6 6m14-12 6 6-6 6m-5-14-5 16"
          stroke={white}
          strokeWidth="3"
          fill="none"
        />
      </motion.g>
      <motion.g
        animate={{
          rotate: active ? -6 : 9,
          x: active ? 4 : 0,
          y: active ? 4 : 0,
        }}
        filter={paint.shadow}
      >
        <rect
          x="47"
          y="43"
          width="37"
          height="37"
          rx="9"
          stroke={edge}
          fill={paint.paper}
        />
        <g transform="translate(65.5 61.5) rotate(45)">
          {[-6, 6].map((x) =>
            [-6, 6].map((y) => (
              <motion.rect
                key={`${x}:${y}`}
                x={x - 5}
                y={y - 5}
                width="10"
                height="10"
                rx="2"
                fill={x === y ? paint.accent : paint.graphite}
                animate={{ x: active ? x * 0.28 : 0, y: active ? y * 0.28 : 0 }}
              />
            )),
          )}
        </g>
      </motion.g>
    </>
  );
}

function Layers({ active, paint }: ArtProps) {
  return (
    <>
      {[1, 0, -1].map((level) => {
        const d =
          "M-32 -3L-5 -16Q0-18 5-16L32-3Q37 0 32 3L5 16Q0 18-5 16L-32 3Q-37 0-32-3Z";
        return (
          <g key={level} transform={`translate(48 ${46 + level * 14})`}>
            <motion.g
              animate={{ y: active ? level * 8 : 0 }}
              filter={paint.shadow}
            >
              <path
                d={d}
                transform="translate(0 4)"
                fill={
                  [edge, "var(--lacquer-dark)", "var(--midnight)"][level + 1]
                }
              />
              <path
                d={d}
                fill={[paint.paper, paint.accent, paint.graphite][level + 1]}
                stroke={level === -1 ? edge : white}
                strokeWidth=".65"
              />
              {level === -1 && (
                <g transform="matrix(1 .48 -1 .48 0 0)">
                  <rect
                    x="-12"
                    y="-11"
                    width="24"
                    height="6"
                    rx="1"
                    fill={paint.graphite}
                  />
                  <rect
                    x="-12"
                    y="-3"
                    width="8"
                    height="14"
                    rx="1"
                    fill={paint.accent}
                  />
                  <path
                    d="M0 -1h11M0 4h11M0 9h6"
                    stroke={edge}
                    strokeWidth="2.5"
                  />
                </g>
              )}
            </motion.g>
          </g>
        );
      })}
    </>
  );
}

function Templates({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-5 48 48)">
      <path
        d="M15 72V27Q15 21 21 21H36L43 28H76Q82 28 82 34V72Q82 78 75 78H21Q15 78 15 72Z"
        fill={paint.graphite}
        filter={paint.shadow}
      />
      {[0, 1].map((index) => (
        <motion.g
          key={index}
          animate={{
            rotate: active ? [-8, 7][index] : [-3, 2][index],
            y: active ? [-12, -6][index] : 0,
          }}
          style={{ originX: 0.5, originY: 1 }}
          transition={{
            delay: active ? 0.065 + index * 0.04 : 0,
            duration: 0.3,
            ease: EASE_OUT,
          }}
          filter={paint.shadow}
        >
          <rect
            x="21"
            y="29"
            width="54"
            height="41"
            rx="4"
            fill={paint.paper}
            stroke={edge}
          />
          <path d="M27 35h9m26 0h6" stroke={paint.graphite} strokeWidth="2" />
          <rect
            x="27"
            y="40"
            width="19"
            height="19"
            rx="2"
            fill={paint.accent}
          />
          <path d="M51 43h17m-17 5h14m-14 5h9" stroke={edge} strokeWidth="2" />
        </motion.g>
      ))}
      <motion.g
        style={{ originY: 1 }}
        animate={{ scaleY: active ? 0.81 : 1 }}
        transition={{
          delay: active ? 0 : 0.08,
          duration: 0.28,
          ease: EASE_OUT,
        }}
      >
        <path
          d="M11 45Q10 41 16 41H82Q87 41 86 46L82 72Q81 78 75 78H21Q15 78 15 73Z"
          fill={paint.accent}
          stroke="var(--lacquer-light)"
        />
        <rect x="23" y="57" width="22" height="12" rx="2" fill={paint.paper} />
        <path d="M27 61h14m-14 4h9" stroke="var(--gray)" strokeWidth="1.5" />
      </motion.g>
    </g>
  );
}

function SwatchBook({ active, paint }: ArtProps) {
  return (
    <g filter={paint.shadow} transform="rotate(10 47 70)">
      {[paint.graphite, paint.paper, paint.accent].map((fill, i) => (
        <motion.g
          key={fill}
          style={{ transformBox: "view-box", transformOrigin: "44px 72px" }}
          animate={{ rotate: (i - 1) * (active ? 48 : 30) }}
        >
          <rect x="31" y="12" width="26" height="74" rx="6" fill={edge} />
          <rect
            x="31"
            y="10"
            width="26"
            height="73"
            rx="6"
            fill={paint.paper}
            stroke={edge}
          />
          <rect x="33" y="12" width="22" height="49" rx="4" fill={fill} />
          <path d="M33 29H55V44H33Z" fill={white} opacity=".28" />
          <path d="M33 44H55V61H33Z" fill={white} opacity=".55" />
          <path d="M33 29H55M33 44H55" stroke={white} strokeWidth="1.5" />
        </motion.g>
      ))}
      <circle cx="44" cy="72" r="5" fill={paint.foil} stroke={edge} />
      <circle cx="44" cy="72" r="2" fill={paint.graphite} />
    </g>
  );
}

function PackageTray({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-9 48 48)" filter={paint.shadow}>
      <rect x="13" y="44" width="70" height="39" rx="9" fill={paint.graphite} />
      <motion.g animate={{ y: active ? 11 : 0 }}>
        <path d="M24 24L48 12L72 24V52L48 65L24 52Z" fill={paint.accent} />
        <path d="M24 24L48 36L72 24L48 12Z" fill="var(--lacquer-light)" />
        <path d="M48 36V65L72 52V24Z" fill="var(--ink)" opacity=".12" />
        <path d="M33 19L57 31V41L63 38V28L39 16Z" fill={paint.paper} />
      </motion.g>
      <path
        d="M13 53H34Q37 66 48 66T62 53H83V75Q83 84 74 84H22Q13 84 13 75Z"
        fill={paint.paper}
        stroke={edge}
      />
      <path d="M40 75H56" stroke={paint.foil} strokeWidth="4" />
    </g>
  );
}

function TypeBlock({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-9 48 48)" filter={paint.shadow}>
      <path
        d="M12 19H68V37H61L56 30H48V68L56 71V78H25V71L32 68V30H24L19 37H12Z"
        fill={paint.graphite}
      />
      <motion.path
        animate={{ x: active ? 5 : 0 }}
        d="M70 32H84M77 32V78M70 78H84"
        stroke={paint.accent}
        strokeWidth="6"
      />
    </g>
  );
}
function Keycap({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-10 48 48)" filter={paint.shadow}>
      <rect x="8" y="33" width="80" height="42" rx="17" fill={paint.graphite} />
      <motion.g animate={{ y: active ? 9 : 0 }}>
        <rect x="9" y="21" width="78" height="44" rx="16" fill={paint.accent} />
        <rect
          x="10"
          y="20"
          width="76"
          height="35"
          rx="15"
          fill={paint.paper}
          stroke={edge}
        />
        <path
          d="M36 38H59M50 29L59 38L50 47"
          fill="none"
          stroke={paint.graphite}
          strokeWidth="6"
        />
      </motion.g>
    </g>
  );
}
function Compass({ active, paint }: ArtProps) {
  return (
    <g filter={paint.shadow}>
      <circle cx="48" cy="48" r="37" fill={paint.foil} stroke={edge} />
      <circle cx="48" cy="48" r="30" fill={paint.graphite} />
      <motion.g
        style={{ transformBox: "view-box", transformOrigin: "48px 48px" }}
        animate={{ rotate: active ? 72 : 31 }}
      >
        <path d="M48 20L59 48H37Z" fill={paint.accent} />
        <path d="M48 76L59 48H37Z" fill={paint.paper} />
        <circle cx="48" cy="48" r="4" fill={paint.foil} />
      </motion.g>
    </g>
  );
}
function Assistant({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(7 48 48)" filter={paint.shadow}>
      <motion.g animate={{ y: active ? -6 : 0 }}>
        <path d="M48 16V35" stroke={paint.foil} strokeWidth="7" />
        <circle cx="48" cy="16" r="9" fill={paint.accent} />
      </motion.g>
      <rect
        x="8"
        y="28"
        width="80"
        height="52"
        rx="21"
        fill={paint.paper}
        stroke={edge}
      />
      <rect
        x="15"
        y="34"
        width="66"
        height="37"
        rx="16"
        fill={paint.graphite}
      />
      <motion.path
        d="M33 47V58M56 47V58"
        animate={{ x: active ? 8 : 0 }}
        stroke={paint.accent}
        strokeWidth="9"
      />
    </g>
  );
}
function BrowserPage({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-7 48 48)" filter={paint.shadow}>
      <rect
        x="9"
        y="15"
        width="78"
        height="66"
        rx="10"
        fill={paint.paper}
        stroke={edge}
      />
      <path d="M20 26H21M32 26H33" stroke={paint.graphite} strokeWidth="7" />
      <rect x="16" y="36" width="64" height="37" rx="6" fill={paint.graphite} />
      <motion.path
        animate={{ scaleX: active ? 1.45 : 1 }}
        d="M32 49H64"
        stroke={white}
        strokeWidth="5"
      />
      <rect x="38" y="57" width="20" height="9" rx="4" fill={paint.accent} />
    </g>
  );
}
function Tiles({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-8 48 48)" filter={paint.shadow}>
      <rect
        x="12"
        y="13"
        width="32"
        height="31"
        rx="8"
        fill={paint.paper}
        stroke={edge}
      />
      <motion.rect
        animate={{ rotate: active ? 12 : 0, y: active ? -6 : 0 }}
        x="51"
        y="13"
        width="32"
        height="31"
        rx="8"
        fill={paint.accent}
      />
      <rect x="12" y="51" width="32" height="31" rx="8" fill={paint.graphite} />
      <rect x="51" y="51" width="32" height="31" rx="8" fill={paint.foil} />
    </g>
  );
}
function PriceTag({ active, paint }: ArtProps) {
  return (
    <g filter={paint.shadow}>
      <motion.g
        animate={{ rotate: active ? -15 : 0 }}
        style={{ transformBox: "view-box", transformOrigin: "67px 28px" }}
      >
        <path
          d="M43 14H79V51L44 86Q41 89 37 85L10 58Q6 54 10 50Z"
          fill={paint.accent}
        />
        <path d="M30 46L49 65" stroke={white} strokeWidth="6" />
        <circle
          cx="66"
          cy="28"
          r="7"
          fill={paint.graphite}
          stroke={white}
          strokeWidth="3"
        />
      </motion.g>
      <path
        d="M66 28Q76 5 88 12"
        fill="none"
        stroke={paint.graphite}
        strokeWidth="5"
      />
    </g>
  );
}
function Quotes({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-7 48 48)" filter={paint.shadow}>
      <path
        d="M21 15H75Q87 15 87 28V58Q87 71 74 71H45L24 85V71Q9 71 9 58V28Q9 15 21 15Z"
        fill={paint.graphite}
      />
      <motion.path
        animate={{ y: active ? -5 : 0 }}
        d="M27 33H43V48L34 57H26L32 47H27ZM53 33H69V48L60 57H52L58 47H53Z"
        fill={paint.accent}
      />
    </g>
  );
}
function Disclosure({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(6 48 48)" filter={paint.shadow}>
      <rect x="10" y="13" width="76" height="32" rx="9" fill={paint.graphite} />
      <path d="M22 29H41" stroke={white} strokeWidth="5" />
      <motion.path
        animate={{ rotate: active ? 180 : 0 }}
        d="M55 25L64 34L73 25"
        stroke={paint.accent}
        strokeWidth="6"
        fill="none"
      />
      <motion.g animate={{ y: active ? 8 : 0 }}>
        <rect
          x="10"
          y="50"
          width="76"
          height="28"
          rx="8"
          fill={paint.paper}
          stroke={edge}
        />
        <path d="M22 64H61" stroke={paint.foil} strokeWidth="6" />
      </motion.g>
    </g>
  );
}
function Pointer({ active, paint }: ArtProps) {
  return (
    <g filter={paint.shadow}>
      <motion.path
        animate={{ opacity: active ? 1 : 0.5, scale: active ? 1.12 : 1 }}
        d="M17 16L7 7M36 17L41 6M16 35L6 40"
        stroke={paint.accent}
        strokeWidth="7"
      />
      <motion.path
        animate={{ x: active ? -4 : 0, y: active ? -4 : 0 }}
        d="M22 21L84 47L60 55L76 77L62 87L46 64L32 83Z"
        fill={paint.graphite}
        stroke={white}
        strokeWidth="4"
      />
    </g>
  );
}
function Journal({ active, paint }: ArtProps) {
  return (
    <g transform="rotate(-10 48 48)" filter={paint.shadow}>
      <rect x="17" y="10" width="63" height="77" rx="8" fill={paint.graphite} />
      <rect
        x="21"
        y="12"
        width="59"
        height="71"
        rx="7"
        fill={paint.paper}
        stroke={edge}
      />
      <path
        d="M32 25H55M32 39H66M32 53H58M32 67H48"
        stroke={paint.graphite}
        strokeWidth="5"
      />
      <motion.path
        animate={{ y: active ? 9 : 0 }}
        d="M59 12H73V37L66 31L59 37Z"
        fill={paint.accent}
      />
    </g>
  );
}

const scenes = {
  assistant: Assistant,
  blocks: Layers,
  browser: BrowserPage,
  compass: Compass,
  components: ComponentKit,
  disclosure: Disclosure,
  journal: Journal,
  keycap: Keycap,
  pointer: Pointer,
  primitives: Controls,
  quotes: Quotes,
  swatches: SwatchBook,
  tag: PriceTag,
  templates: Templates,
  tiles: Tiles,
  tray: PackageTray,
  type: TypeBlock,
};
export type PaperScene = keyof typeof scenes;
export function LibraryPreview({
  scene,
  active,
  size = "size-32",
}: {
  size?: string;
  scene: keyof typeof scenes;
  active: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const Art = scenes[scene];
  return (
    <MotionConfig
      transition={{
        duration: reduced ? DURATION_INSTANT.duration : 0.32,
        ease: EASE_OUT,
      }}
    >
      <svg
        aria-hidden="true"
        className={cn("motion-study overflow-visible", size)}
        data-finish="Paper"
        data-scene={scene}
        viewBox="0 0 96 96"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <filter
            id={`${id}-shadow`}
            x="-60%"
            y="-60%"
            width="220%"
            height="230%"
          >
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="2.2"
              floodColor="var(--ink)"
              floodOpacity=".22"
            />
            <feDropShadow
              dx="0"
              dy=".6"
              stdDeviation=".45"
              floodColor="var(--ink)"
              floodOpacity=".16"
            />
          </filter>
          <pattern
            id={`${id}-grain`}
            width="2.3"
            height="2.3"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(32)"
          >
            <circle cx="1" cy="1" r=".48" fill={white} opacity=".22" />
          </pattern>
          <linearGradient id={`${id}-paper`} x2=".6" y2="1">
            <stop stopColor={white} />
            <stop offset=".65" stopColor="var(--sheet)" />
            <stop offset="1" stopColor="var(--shade)" />
          </linearGradient>
          <linearGradient id={`${id}-graphite`} x2=".85" y2="1">
            <stop stopColor="var(--denim)" />
            <stop offset=".46" stopColor="var(--hide)" />
            <stop offset="1" stopColor="var(--midnight)" />
          </linearGradient>
          <linearGradient id={`${id}-foil`} x2=".85" y2=".35">
            <stop stopColor={edge} />
            <stop offset=".3" stopColor={white} />
            <stop offset=".5" stopColor="var(--gray)" />
            <stop offset=".7" stopColor={white} />
            <stop offset="1" stopColor="var(--gray)" />
          </linearGradient>
          <linearGradient id={`${id}-accent`} x2=".45" y2="1">
            <stop stopColor="var(--lacquer-light)" />
            <stop offset=".72" stopColor="var(--lacquer)" />
            <stop offset="1" stopColor="var(--lacquer-dark)" />
          </linearGradient>
        </defs>
        <g className="illustration">
          <Art active={active && !reduced} paint={pigments(id)} />
        </g>
      </svg>
    </MotionConfig>
  );
}
