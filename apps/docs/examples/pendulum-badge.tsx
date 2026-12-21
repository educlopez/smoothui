import PendulumBadge from "@repo/smoothui/components/pendulum-badge";

export const fullCanvas = true;

export default function PendulumBadgeDemo() {
  return (
    <PendulumBadge
      className="h-[var(--demo-stage-height,30rem)] min-h-88"
      detail="Design & engineering"
      firstName="Atlas"
      lastName="Studio"
      serial="Studio 01"
    />
  );
}
