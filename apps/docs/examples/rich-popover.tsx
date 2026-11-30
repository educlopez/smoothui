"use client";

import RichPopover from "@repo/smoothui/components/rich-popover";
import Image from "next/image";

export default function RichPopoverDemo() {
  return (
    <div className="flex h-64 w-full justify-center pt-4">
      <RichPopover
        href="https://smoothui.dev"
        preview={
          <Image
            alt="SmoothUI homepage preview"
            height={180}
            src="/examples/rich-popover/smoothui.webp"
            width={288}
          />
        }
        side="bottom"
        title="SmoothUI"
        trigger={
          <button
            className="focus-ring state-transition h-fit cursor-pointer rounded-lg border border-border px-3 py-2 text-sm outline-none hover:bg-muted"
            type="button"
          >
            smoothui.dev
          </button>
        }
      />
    </div>
  );
}
