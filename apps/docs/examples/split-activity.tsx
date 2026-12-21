"use client";
import { SplitActivity } from "@repo/smoothui/components/dynamic-island";
export default function SplitActivityDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center">
      <SplitActivity
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 950))}
      />
    </div>
  );
}
