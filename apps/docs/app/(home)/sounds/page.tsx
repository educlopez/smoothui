import { SoundLibrary } from "@docs/components/landing/sound-library";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/sounds" },
  description:
    "Preview, download, and install original SmoothUI sound collections for interface interactions.",
  title: "UI Sounds",
};

export default function SoundsPage() {
  return <SoundLibrary />;
}
