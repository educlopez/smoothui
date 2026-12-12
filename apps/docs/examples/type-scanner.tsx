"use client";
import TypeScanner from "@repo/smoothui/components/type-scanner";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
export default function TypeScannerDemo() {
  const [step, next] = useState(0);
  return (
    <div className="grid w-full max-w-sm justify-items-center gap-4">
      <TypeScanner replay={step} className="w-full rounded-2xl shadow-sm">
        <div className="grid min-h-64 content-between gap-8 bg-smooth-1000 p-6 text-smooth-50">
          <div className="flex items-center justify-between font-mono text-xs">
            <span>STUDIO INDEX</span>
            <span>{step % 2 ? "02" : "01"} / 02</span>
          </div>
          <h3 className="font-semibold text-5xl leading-[.94] tracking-tighter">
            {step % 2 ? "Motion" : "Creative"}
            <br />
            {step % 2 ? "systems" : "direction"}
          </h3>
          <p className="text-sm">
            {step % 2 ? "Prototypes and interfaces" : "Identity and typography"}
          </p>
        </div>
      </TypeScanner>
      <button
        type="button"
        className="focus-ring state-transition flex h-10 items-center gap-2 rounded-full bg-card px-4 font-medium text-sm outline-none ring-1 ring-border hover:bg-muted"
        onClick={() => next((v) => v + 1)}
      >
        <RotateCcw aria-hidden="true" size={14} />
        Switch
      </button>
    </div>
  );
}
