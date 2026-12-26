"use client";

import RichPopover from "@repo/smoothui/components/rich-popover";
import SmoothButton from "@repo/smoothui/components/smooth-button";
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
          <SmoothButton variant="outline" color="neutral" type="button">
            smoothui.dev
          </SmoothButton>
        }
      />
    </div>
  );
}
