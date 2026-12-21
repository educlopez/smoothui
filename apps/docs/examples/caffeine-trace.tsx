import CaffeineTrace from "@repo/smoothui/components/caffeine-trace";

const doses = [
  { amount: 65, hour: 8.5, label: "08:30 · Filter" },
  { amount: 97, hour: 10, label: "10:00 · Espresso" },
  { amount: 105, hour: 12.5, label: "12:30 · Cold brew" },
];

export default function CaffeineTraceDemo() {
  return <CaffeineTrace doses={doses} />;
}
