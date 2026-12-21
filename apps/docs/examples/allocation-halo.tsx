import AllocationHalo from "@repo/smoothui/components/allocation-halo";

const segments = [
  { ink: "var(--color-warning)", label: "Broad equity", value: 37.2 },
  { ink: "var(--color-success)", label: "Infrastructure", value: 29.8 },
  { ink: "var(--color-destructive)", label: "Fixed income", value: 18.9 },
  { ink: "var(--color-info)", label: "Cash", value: 14.1 },
];

export default function AllocationHaloDemo() {
  return <AllocationHalo segments={segments} />;
}
