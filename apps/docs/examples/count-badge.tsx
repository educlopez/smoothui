"use client";

import CountBadge from "@repo/smoothui/components/count-badge";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { Bell } from "lucide-react";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export default function CountBadgeDemo() {
  const [count, setCount] = useState(5);
  return (
    <div className="relative grid h-64 w-full place-items-center">
      <CountBadge count={count} variant="count">
        <SmoothButton
          aria-label="Mark notifications as read"
          className="size-14"
          onClick={() => setCount(0)}
          size="icon-lg"
          variant="outline"
        >
          <Bell aria-hidden="true" />
        </SmoothButton>
      </CountBadge>
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setCount((value) => value + 1)}>
          Add notification
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setCount(98)}>
          Show 98 unread
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
