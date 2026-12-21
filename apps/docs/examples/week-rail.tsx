import WeekRail, {
  type WeekRailDay,
} from "@repo/smoothui/components/week-rail";

export const fullCanvas = true;

const levels = [
  0.36, 0.81, 0.64, 0.22, 0.45, 0.73, 0.53, 0.26, 0.64, 0.91, 0.42, 0.67, 0.33,
  0.48,
];
const weeks: WeekRailDay[][] = [25, 32, 39].map((first, week) =>
  Array.from({ length: 7 }, (_, day) => ({
    date: new Date(Date.UTC(2026, 9, first + day + 1))
      .toISOString()
      .slice(0, 10),
    progress: levels[(week * 7 + day) % levels.length],
  })),
);

export default function WeekRailDemo() {
  return (
    <div className="grid min-h-[var(--demo-stage-height,20rem)] w-full place-items-center px-5">
      <WeekRail label="Strain" weeks={weeks} />
    </div>
  );
}
