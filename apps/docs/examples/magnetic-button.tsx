import MagneticButton from "@repo/smoothui/components/magnetic-button";

export default function MagneticButtonDemo() {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center gap-8">
      <div className="flex items-center gap-12">
        <MagneticButton variant="default">Get Started</MagneticButton>

        <MagneticButton variant="outline">Learn More</MagneticButton>

        <MagneticButton variant="secondary">Contact Us</MagneticButton>
      </div>
    </div>
  );
}
