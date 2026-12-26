"use client";

import type {
  SwapQuote,
  SwapStatus,
  SwapToken,
} from "@repo/smoothui/components/swap-panel";
import SwapPanel from "@repo/smoothui/components/swap-panel";
import { useEffect, useRef, useState } from "react";

const QUOTE_DELAY_MS = 900;
const QUOTE_VALIDITY_MS = 20_000;
const MOCK_RATE = 0.412;

const NEBU: SwapToken = {
  balance: 1280.5,
  name: "Nebula",
  symbol: "NEBU",
};

const LUMEN: SwapToken = {
  name: "Lumen",
  symbol: "LUMEN",
};

const mockQuote = (amount: number, from: SwapToken): SwapQuote => {
  const rate = from === NEBU ? MOCK_RATE : 1 / MOCK_RATE;
  return {
    expiresAt: Date.now() + QUOTE_VALIDITY_MS,
    fee: amount * 0.0002,
    output: amount * rate,
    priceImpact: 0.004,
    rate,
  };
};

export default function SwapPanelDemo() {
  const [amount, setAmount] = useState("100");
  const [status, setStatus] = useState<SwapStatus>("ready");
  const [quote, setQuote] = useState<SwapQuote | undefined>(() =>
    mockQuote(100, NEBU),
  );
  const [error, setError] = useState<string | undefined>();
  const [tokens, setTokens] = useState({ from: NEBU, to: LUMEN });

  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);

  const requestQuote = (nextAmount: string, from = tokens.from) => {
    clearTimeout(pending.current);
    setStatus("quoting");
    setError(undefined);
    pending.current = setTimeout(() => {
      const parsed = Number.parseFloat(nextAmount);
      if (Number.isNaN(parsed) || parsed <= 0) {
        setStatus("error");
        setError("Enter an amount greater than zero.");
        setQuote(undefined);
        return;
      }
      setQuote(mockQuote(parsed, from));
      setStatus("ready");
    }, QUOTE_DELAY_MS);
  };

  const handleAmountChange = (value: string) => {
    setAmount(value);
    requestQuote(value);
  };

  const handleFlip = () => {
    setTokens((prev) => ({ from: prev.to, to: prev.from }));
    const parsed = Number.parseFloat(amount);
    if (Number.isFinite(parsed) && parsed > 0) {
      setQuote(mockQuote(parsed, tokens.to));
    }
    requestQuote(amount, tokens.to);
  };

  const handleSubmit = () => {
    setStatus("submitting");
    clearTimeout(pending.current);
    pending.current = setTimeout(() => setStatus("ready"), QUOTE_DELAY_MS);
  };

  return (
    <div className="flex w-full items-center justify-center py-8">
      <SwapPanel
        amount={amount}
        error={error}
        from={tokens.from}
        onAmountChange={handleAmountChange}
        onFlip={handleFlip}
        onSubmit={handleSubmit}
        quote={quote}
        slippage={0.005}
        status={status}
        to={tokens.to}
      />
    </div>
  );
}
