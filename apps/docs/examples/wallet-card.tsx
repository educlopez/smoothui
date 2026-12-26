"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import type {
  WalletAccount,
  WalletMember,
} from "@repo/smoothui/components/wallet-card";
import WalletCard from "@repo/smoothui/components/wallet-card";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";
import { ArrowUpRight, Plus } from "lucide-react";
import { useState } from "react";

/** The wallet belongs to one person; the rest are who it is shared with. */
const [OWNER, ...SHARED] = somePeople(7, 40);

const accounts: WalletAccount[] = [
  {
    balance: 4820.42,
    currency: "USD",
    expiry: "08/29",
    gradient:
      "bg-[linear-gradient(145deg,oklch(0.5_0.13_268),oklch(0.25_0.08_268))]",
    holder: OWNER.name,
    id: "everyday",
    label: "Everyday",
    last4: "4242",
    network: "visa",
  },
  {
    balance: 12_300,
    currency: "USD",
    expiry: "02/31",
    gradient:
      "bg-[linear-gradient(145deg,oklch(0.52_0.11_158),oklch(0.26_0.06_158))]",
    holder: OWNER.name,
    id: "savings",
    label: "Savings",
    last4: "1190",
    network: "mastercard",
  },
  {
    balance: 962.75,
    currency: "EUR",
    expiry: "11/28",
    gradient:
      "bg-[linear-gradient(145deg,oklch(0.62_0.13_62),oklch(0.32_0.08_48))]",
    holder: OWNER.name,
    id: "travel",
    label: "Travel",
    last4: "0087",
    network: "amex",
  },
  {
    balance: 48_150.9,
    currency: "USD",
    expiry: "05/30",
    gradient:
      "bg-[linear-gradient(145deg,oklch(0.4_0.02_264),oklch(0.18_0.01_264))]",
    holder: OWNER.name,
    id: "reserve",
    label: "Reserve",
    last4: "7731",
    network: "generic",
  },
];

const members: WalletMember[] = SHARED.map((person) => ({
  avatar: getAvatarUrl(person.avatar),
  id: person.id,
  name: person.name,
}));

export default function WalletCardDemo() {
  const [activeId, setActiveId] = useState("everyday");
  const [hidden, setHidden] = useState(false);

  return (
    <div className="flex w-full items-center justify-center gap-6 py-10 sm:gap-9">
      <WalletCard
        accounts={accounts}
        actions={
          <div className="flex gap-2">
            <SmoothButton
              prefix={<Plus />}
              shape="pill"
              size="sm"
              variant="outline"
            >
              Add
            </SmoothButton>
            <SmoothButton
              color="accent"
              shape="pill"
              size="sm"
              suffix={<ArrowUpRight />}
              variant="candy"
            >
              Send
            </SmoothButton>
          </div>
        }
        activeId={activeId}
        className="w-full max-w-[320px] sm:w-[320px] sm:shrink-0"
        hidden={hidden}
        members={members}
        onActiveChange={setActiveId}
        onHiddenChange={setHidden}
      />

      <div className="hidden w-[178px] shrink-0 flex-col gap-1.5 sm:flex">
        <p className="pb-1 font-medium text-[11px] text-muted-foreground">
          Switch card
        </p>
        {accounts.map((account) => {
          const isActive = account.id === activeId;

          return (
            <button
              className={`ease flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
              key={account.id}
              onClick={() => setActiveId(account.id)}
              type="button"
            >
              <span className="font-medium text-[12px]">{account.label}</span>
              <span className="text-[11px] tabular-nums">
                &bull;&bull;&bull;&bull; {account.last4}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
