"use client";

import { useEffect, useRef, useState } from "react";
import type { SlotVariant, SlotSymbol } from "@/lib/slot-variants";

// Редкие символы весят меньше — выпадают реже. Индекс веса соответствует
// индексу символа в variant.symbols (0 — самый частый, последний — джекпот).
const WEIGHTS = [4, 3, 2, 1];

function pickSymbol(symbols: SlotSymbol[]) {
  const weights = WEIGHTS.slice(0, symbols.length);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let roll = Math.random() * totalWeight;

  for (let i = 0; i < symbols.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return symbols[i];
  }
  return symbols[symbols.length - 1];
}

function randomGrid(variant: SlotVariant): SlotSymbol[][] {
  return Array.from({ length: variant.rows }, () =>
    Array.from({ length: variant.columns }, () => pickSymbol(variant.symbols))
  );
}

// "Фишки" для ставки — берём из стандартного набора казино-номиналов
// те, что попадают в диапазон minBet–maxBet текущей темы.
const CHIP_DENOMINATIONS = [5, 10, 25, 50, 100, 250, 500, 1000];

function getChipOptions(minBet: number, maxBet: number) {
  const options = CHIP_DENOMINATIONS.filter((v) => v >= minBet && v <= maxBet);
  return options.length > 0 ? options : [minBet, maxBet];
}

const START_BALANCE = 1000;
const TICK_MS = 80; // как часто "мигают" символы во время прокрута
const BASE_SPIN_MS = 500; // время прокрута первого (левого) барабана
const COLUMN_STAGGER_MS = 220; // насколько позже останавливается каждый следующий барабан

type Props = {
  variant: SlotVariant;
};

export function SlotMachine({ variant }: Props) {
  const [balance, setBalance] = useState(START_BALANCE);
  const [bet, setBet] = useState(variant.minBet);
  const [grid, setGrid] = useState<SlotSymbol[][]>(() => randomGrid(variant));
  const [lockedColumns, setLockedColumns] = useState<boolean[]>(() =>
    Array(variant.columns).fill(true)
  );
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chips = getChipOptions(variant.minBet, variant.maxBet);

  // На случай ухода со страницы посреди анимации.
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function spin() {
    if (spinning || balance < bet) return;

    // Итог решаем сразу, в начале прокрута — анимация только его показывает.
    const finalGrid = randomGrid(variant);
    const startedAt = Date.now();

    setSpinning(true);
    setMessage(null);
    setBalance((b) => b - bet);
    setLockedColumns(Array(variant.columns).fill(false));

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;

      const newLocked = Array.from({ length: variant.columns }, (_, col) => {
        const stopAt = BASE_SPIN_MS + col * COLUMN_STAGGER_MS;
        return elapsed >= stopAt;
      });
      setLockedColumns(newLocked);

      setGrid((current) =>
        current.map((row, rowIndex) =>
          row.map((cell, colIndex) =>
            newLocked[colIndex]
              ? finalGrid[rowIndex][colIndex]
              : pickSymbol(variant.symbols)
          )
        )
      );

      if (newLocked.every(Boolean)) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;

        let totalPrize = 0;
        for (const row of finalGrid) {
          const lineWins = row.every((s) => s.icon === row[0].icon);
          if (lineWins) totalPrize += bet * row[0].multiplier;
        }

        if (totalPrize > 0) {
          setBalance((b) => b + totalPrize);
          setMessage(`Выигрыш! +${totalPrize} фишек`);
        } else {
          setMessage("Не повезло. Попробуй ещё раз.");
        }

        setSpinning(false);
      }
    }, TICK_MS);
  }

  return (
    <div className="rounded-card border border-line bg-surface p-6 md:p-8">
      {/* Табло баланса/ставки */}
      <div className="mb-6 flex items-center justify-between rounded-lg border border-line bg-surface-2 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">
            Баланс
          </p>
          <p className="font-display text-2xl font-bold text-gold">
            {balance}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-widest text-muted">
            Ставка
          </p>
          <p className="font-display text-2xl font-bold text-gold">{bet}</p>
        </div>
      </div>

      {/* Сетка барабанов. Столбец мигает случайными символами, пока не
          "остановился" — это и есть анимация прокрута. */}
      <div
        className="mx-auto grid w-fit gap-1.5 md:gap-2"
        style={{
          gridTemplateColumns: `repeat(${variant.columns}, minmax(0, 1fr))`,
        }}
      >
        {grid.flatMap((row, rowIndex) =>
          row.map((symbol, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`flex h-12 w-12 items-center justify-center rounded-lg border text-xl transition-transform md:h-14 md:w-14 md:text-2xl ${
                spinning && !lockedColumns[colIndex]
                  ? "scale-95 animate-pulse border-gold/40 bg-bg"
                  : "border-line bg-bg"
              }`}
            >
              {symbol.icon}
            </div>
          ))
        )}
      </div>

      {message && (
        <p
          className={`mt-6 text-center font-semibold ${
            message.startsWith("Выигрыш") ? "text-win" : "text-loss"
          }`}
        >
          {message}
        </p>
      )}

      {/* Фишки для выбора ставки */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {chips.map((value) => (
          <button
            key={value}
            onClick={() => setBet(value)}
            disabled={spinning}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors disabled:opacity-30 ${
              value === bet
                ? "border-gold bg-gold/20 text-gold"
                : "border-gold/40 bg-surface-2 text-gold/80 hover:bg-gold/10"
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <button
          onClick={spin}
          disabled={spinning || balance < bet}
          className="rounded-full bg-gold px-12 py-4 font-display text-lg font-bold text-bg transition-colors hover:bg-gold-strong disabled:opacity-50"
        >
          {spinning ? "Крутим..." : "Крутить"}
        </button>
      </div>
    </div>
  );
}
