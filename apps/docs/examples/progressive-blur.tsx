"use client";

import ProgressiveBlur from "@repo/smoothui/components/progressive-blur";

const RELEASES = [
  "New workspace invitations",
  "Export progress",
  "Improved image previews",
  "Revision history",
  "Review notifications",
  "Command palette shortcuts",
  "Keyboard navigation updates",
  "Theme preferences",
  "Activity filters",
  "Search improvements",
];

export default function ProgressiveBlurDemo() {
  return (
    <div className="relative mx-auto h-52 w-full max-w-72 overflow-hidden">
      <section
        aria-label="Release updates"
        className="focus-ring h-full overflow-y-auto rounded-md px-3 outline-none"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to focus the scroll region.
        tabIndex={0}
      >
        <ul className="divide-y divide-border pb-14 text-sm">
          {RELEASES.map((item) => (
            <li className="py-3 text-foreground" key={item}>
              {item}
            </li>
          ))}
        </ul>
      </section>
      <ProgressiveBlur blur={20} direction="bottom" layers={6} />
    </div>
  );
}
