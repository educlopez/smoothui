"use client";

import DurationPicker from "@repo/smoothui/components/duration-picker";

export default function DurationPickerDemo() {
  return (
    <DurationPicker
      defaultValue={90}
      label="Timer"
      units={["minutes", "seconds"]}
    />
  );
}
