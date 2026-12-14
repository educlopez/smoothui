import InvoicePleat from "@repo/smoothui/components/invoice-pleat";
import Image from "next/image";

const items = [
  { label: "Studio membership", value: "€24.00" },
  { label: "Extra storage", value: "€5.00" },
  { label: "Studio credit", value: "−€4.00" },
];
const url =
  "data:text/plain;charset=utf-8,Studio%20membership%0AInvoice%20ST-0126%0AStudio%20membership%3A%20EUR%2024.00%0AExtra%20storage%3A%20EUR%205.00%0AStudio%20credit%3A%20EUR%20-4.00%0ATotal%3A%20EUR%2025.00";
export default function InvoicePleatDemo() {
  return (
    <InvoicePleat
      downloadUrl={url}
      invoiceNumber="ST-0126"
      portrait={
        <Image
          alt=""
          height={112}
          width={112}
          src="/examples/portraits/edu-calvo.webp"
          unoptimized
        />
      }
      items={items}
      total="€25.00"
    />
  );
}
