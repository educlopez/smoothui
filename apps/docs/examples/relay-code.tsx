"use client";

import RelayCode from "@repo/smoothui/components/relay-code";

const sampleCodes = ["V6KM-R8NP", "HN4P-Q7KD", "T8JX-5KPW", "R2HX-V6AC"];

function regenerate(current: string) {
  return (
    sampleCodes[(sampleCodes.indexOf(current) + 1) % sampleCodes.length] ??
    "V6KM-R8NP"
  );
}

export default function RelayCodeDemo() {
  return (
    <div className="grid min-h-64 w-full place-items-center px-3">
      <RelayCode defaultValue="V6KM-R8NP" onRegenerate={regenerate} />
    </div>
  );
}
