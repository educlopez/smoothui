import PhaseLedger, {
  type PhaseNight,
  type PhaseRange,
} from "@repo/smoothui/components/phase-ledger";

const nights: PhaseNight[] = Array.from({ length: 30 }, (_, i) => ({
  date: i < 22 ? `Oct ${10 + i}` : `Nov ${i - 21}`,
  minutes: [
    58 + ((i * 29) % 39),
    68 + ((i * 17) % 64),
    162 + ((i * 31) % 89),
    15 + ((i * 19) % 53),
  ],
}));

const ranges: PhaseRange[] = [
  {
    id: "day",
    label: "Day",
    nights: nights.slice(-1),
    period: "Thursday, Nov 7",
    score: 86,
    timeline: [
      3, 2, 2, 1, 1, 2, 0, 0, 0, 1, 2, 2, 1, 1, 2, 3, 2, 0, 0, 1, 1, 2, 1, 2, 2,
      3, 2, 1, 2, 3, 2, 2, 1, 3,
    ],
  },
  {
    id: "week",
    label: "Week",
    nights: nights.slice(-7),
    period: "Nov 1 – 7",
    score: 82,
  },
  { id: "month", label: "Month", nights, period: "Oct 10 – Nov 8", score: 84 },
];

export default function PhaseLedgerDemo() {
  return <PhaseLedger ranges={ranges} />;
}
