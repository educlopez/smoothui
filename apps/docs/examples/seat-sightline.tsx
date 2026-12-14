import SeatSightline from "@repo/smoothui/components/seat-sightline";

export const fullCanvas = true;

const occupied = [
  "110000000010",
  "000001000000",
  "000100001100",
  "100000111000",
  "001100000011",
  "010000000111",
  "001110110000",
  "111000001111",
].map((row) => Array.from(row, (seat) => seat === "1"));

export default function SeatSightlineDemo() {
  return (
    <SeatSightline
      className="min-h-[max(28rem,var(--demo-stage-height,100dvh))] [[data-gallery-capture]_&]:min-h-dvh"
      occupied={occupied}
      subtitle="Fri 18 Dec · 20:30 · Hall 3"
      title="Afterlight"
    />
  );
}
