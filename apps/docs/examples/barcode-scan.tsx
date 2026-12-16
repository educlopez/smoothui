import BarcodeScan from "@repo/smoothui/components/barcode-scan";

export default function BarcodeScanDemo() {
  return (
    <div className="@container mx-auto w-full max-w-4xl px-6 py-24">
      <div className="flex flex-wrap items-center justify-center gap-x-[.24em] gap-y-[.42em] text-balance font-medium text-[clamp(2rem,7.6cqi,4.75rem)] leading-none tracking-[-.065em]">
        <span>Ready for</span>
        <BarcodeScan code="42.08.17.26" label="checkout" />
      </div>
    </div>
  );
}
