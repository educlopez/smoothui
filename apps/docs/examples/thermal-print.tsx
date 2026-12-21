"use client";
import ThermalPrint from "@repo/smoothui/components/thermal-print";
import { Bookmark, RotateCcw } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function ThermalPrintDemo() {
  const [step, next] = useState(0);
  return (
    <div className="grid w-full max-w-xs justify-items-center gap-3">
      <ThermalPrint replay={step} className="w-full rounded-2xl shadow-sm">
        <article className="grid gap-2 bg-card p-4 text-foreground">
          <Image
            src={art.glacierFace.src}
            alt={art.glacierFace.alt}
            width={1200}
            height={800}
            unoptimized
            className="aspect-[1.65] w-full rounded-xl object-cover"
          />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg tracking-tight">
                A week in the Alps
              </h3>
              <p className="text-muted-foreground text-sm">
                Field notes · 6 min read
              </p>
            </div>
            <Bookmark aria-hidden="true" size={19} />
          </div>
        </article>
      </ThermalPrint>
      <button
        type="button"
        className="focus-ring state-transition flex h-10 items-center gap-2 rounded-full bg-card px-4 font-medium text-sm outline-none ring-1 ring-border hover:bg-muted"
        onClick={() => next((v) => v + 1)}
      >
        <RotateCcw aria-hidden="true" size={14} />
        Replay
      </button>
    </div>
  );
}
