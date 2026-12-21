"use client";

import FoldTunnel from "@repo/smoothui/components/fold-tunnel";
import { GALLERY_ART as art } from "./shared/gallery-art";

const plates = [
  [art.terracotta, "Ochre ridges"],
  [art.sapphireLake, "Sapphire lake"],
  [art.poppyField, "Poppy field"],
  [art.cove, "Tidal cove"],
  [art.roseIce, "Rose ice"],
  [art.turquoiseFalls, "Turquoise falls"],
  [art.redEscarpment, "Red escarpment"],
  [art.glacier, "Glacial lagoon"],
  [art.sunlitGrove, "Sunlit grove"],
  [art.inkTide, "Ink tide"],
  [art.striatedDunes, "Striated dunes"],
  [art.winterCascade, "Winter cascade"],
  [art.sandstoneWindow, "Sandstone arch"],
] as const;

const items = plates.map(([{ src }, label]) => ({ label, src }));

export default function FoldTunnelDemo() {
  return (
    <FoldTunnel
      className="h-(--demo-stage-height) min-h-64 w-full"
      items={items}
      label="Landscape gallery"
    />
  );
}
