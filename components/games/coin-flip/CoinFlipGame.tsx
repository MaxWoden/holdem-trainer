"use client";

import { startTransition, useOptimistic, useState } from "react";
import { BetForm } from "./BetForm";
import { BetHistory, type Bet } from "./BetHistory";

// Форма и список — соседи, поэтому общее состояние живёт в их родителе.
export function CoinFlipGame({
  slug,
  minBet,
  maxBet,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
}) {
  // Настоящий список: только то, что принял сервер.
  const [bets, setBets] = useState<Bet[]>([]);

  // Показываемый список: настоящий + временная ставка, пока сервер думает.
  const [optimisticBets, addOptimisticBet] = useOptimistic(
    bets,
    (currentBets, amount: number) => [
      ...currentBets,
      { amount, pending: true },
    ],
  );

  function confirmBet(amount: number) {
    // Обновление после await нужно оборачивать в startTransition.
    startTransition(() => {
      setBets((prev) => [...prev, { amount }]);
    });
  }

  return (
    <div className="space-y-6">
      <BetForm
        slug={slug}
        minBet={minBet}
        maxBet={maxBet}
        onOptimisticBet={addOptimisticBet}
        onBetConfirmed={confirmBet}
      />
      <BetHistory bets={optimisticBets} />
    </div>
  );
}
