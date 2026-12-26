"use client";

import AgentAvatar from "@repo/smoothui/components/agent-avatar";

const seeds = ["Harper", "Lucas", "Olivia", "Benjamin", "Charlotte"];

const AgentAvatarDemo = () => (
  <div className="flex flex-wrap items-center justify-center gap-6 p-8">
    {seeds.map((seed) => (
      <div className="text-center" key={seed}>
        <AgentAvatar seed={seed} size={80} />
        <p className="mt-2 text-muted-foreground text-sm">{seed}</p>
      </div>
    ))}
  </div>
);

export default AgentAvatarDemo;
