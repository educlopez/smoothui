import ScrollRevealParagraph from "@repo/smoothui/components/scroll-reveal-paragraph";

const PASSAGE =
  "At low tide, the coastline turns into a map of shallow pools and black stone. The water moves quietly through the gaps, leaving a thin line of silver on every ledge.";

export default function ScrollRevealParagraphDemo() {
  return (
    <div className="flex min-h-[26rem] w-full max-w-lg flex-col justify-center px-4">
      <ScrollRevealParagraph className="text-foreground" paragraph={PASSAGE} />
    </div>
  );
}
