"use client";

import AnimatedTags from "@repo/smoothui/components/animated-tags";
import { useState } from "react";

const Example = () => {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  return (
    <div className="flex w-full items-center justify-center px-4">
      <AnimatedTags
        initialTags={[
          "react",
          "typescript",
          "tailwindcss",
          "nextjs",
          "framer-motion",
          "shadcn",
        ]}
        onChange={setSelectedTags}
        selectedTags={selectedTags}
      />
    </div>
  );
};

export default Example;
