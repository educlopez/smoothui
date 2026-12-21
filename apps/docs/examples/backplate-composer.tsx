"use client";

import BackplateComposer from "@repo/smoothui/components/backplate-composer";
import { Database, Files, Layers3 } from "lucide-react";
import { useState } from "react";

export default function BackplateComposerDemo() {
  const [project, setProject] = useState("Select a project");
  return (
    <BackplateComposer
      onConnect={() => setProject("Select a project")}
      onPickProject={() => setProject("Studio workspace")}
      projectLabel={project}
      providers={
        <span aria-hidden="true" className="flex items-center -space-x-0.5">
          <Files className="size-3 text-brand" />
          <Layers3 className="size-3 text-info" />
          <Database className="size-3 text-green-ink" />
        </span>
      }
    />
  );
}
