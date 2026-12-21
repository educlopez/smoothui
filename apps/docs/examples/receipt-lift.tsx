import ReceiptLift from "@repo/smoothui/components/receipt-lift";

const receipt = {
  date: "Dec 14, 2026",
  lines: [
    { label: "Flat white", value: "€4.20" },
    { label: "Filter", value: "€3.10" },
    { label: "Pear tart", value: "€5.50" },
  ],
  total: "€12.80",
  vendor: "Railway Coffee",
};

export default function ReceiptLiftDemo() {
  return (
    <ReceiptLift
      receipt={receipt}
      receiptImage="/examples/receipt-lift/railway-coffee.svg"
    />
  );
}
