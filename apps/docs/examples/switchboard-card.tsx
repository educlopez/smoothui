"use client";

import SwitchboardCard from "@repo/smoothui/components/switchboard-card";

export default function SwitchboardCardDemo() {
  return (
    <SwitchboardCard
      columns={14}
      randomLights
      rows={5}
      subtitle="Build activity"
      title="Deployments"
      variant="default"
    />
  );
}
