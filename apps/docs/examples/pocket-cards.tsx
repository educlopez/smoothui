import PocketCards from "@repo/smoothui/components/pocket-cards";

const cards = [
  {
    balance: "$12,840.00",
    color: "color-mix(in oklch, var(--color-green-ink) 56%, var(--color-card))",
    digits: "0248",
    id: "reserve",
    ink: "var(--color-on-brand)",
    title: "Reserve",
  },
  {
    balance: "$2,340.50",
    color: "color-mix(in oklch, var(--color-blue-ink) 56%, var(--color-card))",
    digits: "4281",
    id: "everyday",
    ink: "var(--color-on-brand)",
    title: "Everyday",
  },
  {
    balance: "$816.24",
    color: "var(--color-amber)",
    digits: "9207",
    id: "studio",
    ink: "var(--color-amber-fg)",
    title: "Studio",
  },
];

export default function PocketCardsDemo() {
  return <PocketCards cards={cards} className="dark" />;
}
