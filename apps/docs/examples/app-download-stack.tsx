"use client";

import AppDownloadStack, {
  type AppData,
} from "@repo/smoothui/components/app-download-stack";
import { appIconById } from "@smoothui/data/app-icons";

// A creative-work starter set, so the stack reads as a considered bundle rather
// than four unrelated apps.
const demoApps: AppData[] = [
  "final-cut-pro-create-video",
  "logic-pro-make-music",
  "pixelmator-pro-edit-images",
  "motion-animate-effects",
  "compressor-encode-media",
]
  .map((id, index) => {
    const app = appIconById(id);
    return app
      ? { icon: `${app.src}?tr=w-128`, id: index + 1, name: app.name }
      : null;
  })
  .filter((app): app is AppData => app !== null);

export default function AppDownloadStackDemo() {
  return <AppDownloadStack apps={demoApps} title="Starter Mac" />;
}
