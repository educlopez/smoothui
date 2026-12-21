"use client";
import StreamFunnel from "@repo/smoothui/components/stream-funnel";

const groups = [
  { counts: [3240, 2560, 1980, 1516], id: "all", label: "All" },
  { counts: [1741, 1424, 1074, 957], id: "physio", label: "Physio" },
  { counts: [2114, 1546, 1245, 832], id: "rehab", label: "Rehab" },
  { counts: [1494, 1290, 1097, 761], id: "day", label: "Day ward" },
];
export default function StreamFunnelDemo() {
  return (
    <div className="grid min-h-72 w-full place-items-center px-3">
      <StreamFunnel
        groups={groups}
        stages={["Referred", "Seen", "Treated", "Recovered"]}
      />
    </div>
  );
}
