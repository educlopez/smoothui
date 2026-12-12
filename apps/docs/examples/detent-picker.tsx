"use client";
import DetentPicker from "@repo/smoothui/components/detent-picker";
export default function DetentPickerDemo() {
  return (
    <DetentPicker
      options={["Atlas", "Cedar", "Orbit", "Nova", "Sonnet", "Opus", "Prism"]}
      defaultValue={3}
    />
  );
}
