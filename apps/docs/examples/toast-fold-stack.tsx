"use client";
import { FoldToastStack } from "@repo/smoothui/components/toast";
import { useState } from "react";

const notices = [
  {
    action: { label: "Review proof", onClick: () => undefined },
    description: "The first print proof is ready for approval.",
    id: "shipment",
    title: "Proof ready",
  },
  {
    action: { label: "Review colors", onClick: () => undefined },
    description: "The color pass is ready for a second look.",
    id: "review",
    title: "Review requested",
  },
  {
    description: "All high-resolution exports were saved.",
    id: "archive",
    title: "Archive complete",
  },
];
export default function FoldToastStackDemo() {
  const [items, setItems] = useState(notices);
  const [opened, setOpened] = useState<string>();
  return (
    <div className="grid min-h-60 w-full place-items-center px-4">
      <FoldToastStack
        items={items.map((item) =>
          item.action
            ? {
                ...item,
                action: { ...item.action, onClick: () => setOpened(item.id) },
                description:
                  opened === item.id
                    ? "Opened in this workspace."
                    : item.description,
              }
            : item,
        )}
        onDismiss={(id) =>
          setItems((current) => current.filter((entry) => entry.id !== id))
        }
      />
    </div>
  );
}
