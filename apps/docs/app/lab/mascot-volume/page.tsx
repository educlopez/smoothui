import { resolveOutfit } from "@docs/components/mascot/costumes";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MascotVolumeDemo } from "./mascot-volume-demo";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Mascot Volume | SmoothUI Lab",
};

export default async function MascotVolumePage({
  searchParams,
}: {
  searchParams: Promise<{ outfit?: string | string[]; v?: string | string[] }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  const { outfit, v } = await searchParams;
  const initialOutfit = resolveOutfit(
    typeof outfit === "string" ? outfit : null,
  );
  const initialMaterial = Math.max(
    0,
    ["1", "2", "3"].indexOf(typeof v === "string" ? v : ""),
  );
  return (
    <main className="mx-auto max-w-[64rem] px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <header className="mb-6 max-w-lg space-y-3">
        <p className="font-mono text-muted-foreground text-xs uppercase tracking-widest">
          SmoothUI / Local lab
        </p>
        <h1 className="font-medium text-4xl tracking-tight sm:text-5xl">
          Mascot Volume
        </h1>
        <p className="text-muted-foreground">
          Move the pointer to guide the eyes, or use the slider to inspect the
          model.
        </p>
      </header>
      <MascotVolumeDemo
        initialMaterial={initialMaterial}
        initialOutfit={initialOutfit}
      />
    </main>
  );
}
