"use client";

import { startTransition, useOptimistic, useState } from "react";
import type { CoinFlipResult } from "@/app/_actions/coin-flip";
import type { CoinSide } from "@/lib/coin-flip";
import { BetForm } from "./BetForm";
import { BetHistory, type Bet } from "./BetHistory";
import { Coin } from "./Coin";

const FLIP_TURNS = 5; // полных оборотов за бросок

// Угол, на котором монета ляжет нужной стороной вверх.
// Тот же приём, что у колеса рулетки: текущий угол + обороты + добор до цели.
function rotationFor(current: number, side: CoinSide, turns: number) {
  const target = side === "heads" ? 0 : 180;
  const currentMod = ((current % 360) + 360) % 360;
  const delta = (target - currentMod + 360) % 360;
  return current + turns * 360 + delta;
}

// Форма и история — соседи, поэтому общее состояние живёт в их родителе.
export function CoinFlipGame({
  slug,
  minBet,
  maxBet,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
}) {
  // Настоящая история: только броски, которые провёл сервер.
  const [bets, setBets] = useState<Bet[]>([]);

  // Показываемая история: настоящая + временная ставка сверху, пока сервер думает.
  const [optimisticBets, addOptimisticBet] = useOptimistic(
    bets,
    (currentBets, bet: { amount: number; side: CoinSide }) => [
      { ...bet, pending: true },
      ...currentBets,
    ],
  );

  const [rotation, setRotation] = useState(0);
  const [tosses, setTosses] = useState(0);

  // Запускает переворот: сервер уже решил, какой стороной ляжет монета.
  function flip(side: CoinSide, reduceMotion: boolean) {
    setRotation((current) =>
      rotationFor(current, side, reduceMotion ? 0 : FLIP_TURNS),
    );
    setTosses((count) => count + 1);
  }

  function confirmBet(flipResult: CoinFlipResult) {
    const { amount, side, result, payout } = flipResult;
    if (!side || !result) return;

    // Обновление после await нужно оборачивать в startTransition.
    startTransition(() => {
      setBets((prev) => [{ amount, side, result, payout }, ...prev]);
    });
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      {/* Игровой стол: монета на сукне */}
      <div className="felt flex min-h-80 flex-col items-center justify-center gap-6 rounded-card border-4 border-wood p-8 shadow-inner">
        <Coin rotation={rotation} tosses={tosses} />
        <p className="text-sm text-white/70">Орёл — 🦅 · Решка — ★</p>
      </div>

      <div className="space-y-6">
        <BetForm
          slug={slug}
          minBet={minBet}
          maxBet={maxBet}
          onOptimisticBet={addOptimisticBet}
          onFlip={flip}
          onBetConfirmed={confirmBet}
        />
        <BetHistory bets={optimisticBets} />
      </div>
    </div>
  );
}
