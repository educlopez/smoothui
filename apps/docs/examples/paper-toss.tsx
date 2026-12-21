"use client";

import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import PaperToss from "@repo/smoothui/components/paper-toss";

export default function PaperTossDemo() {
  const play = useInterfaceSound();
  return (
    <PaperToss fileName="Alpine study.png" onDiscard={() => play("drop")} />
  );
}
