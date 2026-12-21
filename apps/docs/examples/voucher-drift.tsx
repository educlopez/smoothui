import VoucherDrift from "@repo/smoothui/components/voucher-drift";

const vouchers = [
  { code: "WEEKEND", saving: 24 },
  { code: "STUDIO", saving: 12 },
  { code: "WELCOME", saving: 9 },
];

export default function VoucherDriftDemo() {
  return <VoucherDrift total={134} vouchers={vouchers} />;
}
