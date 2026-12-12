import { readFileSync } from "node:fs";
import { join } from "node:path";

function source(file: string) {
  return readFileSync(
    join(process.cwd(), "components/gallery/libraries", file),
    "utf8"
  ).replaceAll("@repo/smoothui/components/", "@/components/smoothui/");
}
export const elementSource = () => source("elements.tsx");
export function librarySources() {
  return {
    album: source("album.tsx"),
    elements: elementSource(),
    gradient: source("gradient.tsx"),
    pass: source("pass.tsx"),
    reactions: source("reactions.tsx"),
    voice: source("voice.tsx"),
    water: source("water.tsx"),
  };
}
