import LiquidGrip from "@repo/smoothui/components/liquid-grip";
export default function LiquidGripDemo() {
  return (
    <div className="min-h-[20rem] w-full max-w-sm pt-4">
      <LiquidGrip
        label="Message"
        hint="Visible to your workspace."
        placeholder="Write a note to the team…"
      />
    </div>
  );
}
