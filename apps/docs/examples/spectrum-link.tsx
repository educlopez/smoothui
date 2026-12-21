"use client";
import SpectrumLink from "@repo/smoothui/components/spectrum-link";
export default function SpectrumLinkDemo() {
  return (
    <nav aria-label="Collections" className="grid gap-1 text-xl tracking-tight">
      <SpectrumLink
        className="min-h-11 items-center"
        href="/docs/components?category=Backgrounds"
      >
        Atmosphere
      </SpectrumLink>
      <SpectrumLink
        className="min-h-11 items-center"
        href="/docs/components?category=Text"
      >
        Typography
      </SpectrumLink>
      <SpectrumLink
        className="min-h-11 items-center"
        href="/docs/components?category=Apple"
      >
        Interactions
      </SpectrumLink>
    </nav>
  );
}
