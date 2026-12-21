"use client";
import DownloadFold from "@repo/smoothui/components/download-fold";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function DownloadFoldDemo() {
  return (
    <DownloadFold preview download="coast.webp" href={art.redEscarpment.src} />
  );
}
