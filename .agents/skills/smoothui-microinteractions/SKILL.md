---
name: smoothui-microinteractions
description: >-
  Build SmoothUI hover, focus, press, drag and async feedback interactions. Use for animated links, file receipts, pickers and small stateful controls.
---

# Microinteractions

Write the state transitions first. Separate the real action from cosmetic timing. Choose the smallest reference in packages/smoothui/components:

- spectrum-link: text only. Segment graphemes, keep a continuous accessible name. For a stepped flash apply steps(1,end) to each keyframe interval, not to the WAAPI effect as a whole: a transparent first frame otherwise holds for the entire effect. Inspect at 80 and 135 ms.
- preview-trail: image windows only. Defer pointer tracking to fine pointers. Separate the target coordinates from the trailing positions. Stop requestAnimationFrame at rest, restart on input and cancel on unmount. Confirm touch follows the link on first tap and keyboard blur closes the stack.
- download-fold: idle, transfer, saved, retry and cancel. Preview is opt-in. Never report a native download as saved to disk. Unknown Content-Length needs indeterminate feedback, and abort must not race a retry.
- focus-image: measure the thumbnail before opening, preserve the crop as it expands and restore focus on close. Test a short drag, dismissal, Escape and reopening.

Use shared timing from packages/smoothui/lib/animation.ts. Keep browser navigation and modified clicks intact. Compose consumer handlers before starting local work and respect defaultPrevented. Prefer a single state owner. Do not combine independent effects behind one large prop surface just because they share a reference.

Exercise enter/leave before the first animation finishes, two quick clicks, interrupted drag and reduced motion. Check the idle and success layouts with long labels and no content shift in neighbouring controls.
