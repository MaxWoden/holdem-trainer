"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SlotVariant, SlotSymbol } from "@/lib/slot-variants";
import { pickSymbol } from "@/lib/slots";
import { formatChips } from "@/lib/format";
import { spinSlots, type SlotsResult } from "@/app/_actions/slots";
import { useRoundKey } from "@/lib/use-round-key";
import { Chip } from "@/components/ui/Chip";
import { buttonClass } from "@/components/ui/button";

// Для мигания барабанов во время прокрута. На итог это не влияет —
// его считает сервер, — поэтому здесь достаточно Math.random.
const flickerRandomInt = (max: number) => Math.floor(Math.random() * max);

// Стартовая сетка без случайности: компонент сначала рендерится на сервере,
// потом «оживает» в браузере, и обе версии обязаны совпасть (гидрация).
// Math.random() при старте дал бы две разные сетки и ошибку гидрации.
function initialGrid(variant: SlotVariant): SlotSymbol[][] {
  return Array.from({ length: variant.rows }, (_, row) =>
    Array.from(
      { length: variant.columns },
      (_, col) => variant.symbols[(row + col) % variant.symbols.length]
    )
  );
}

// "Фишки" для ставки — берём из стандартного набора казино-номиналов
// те, что попадают в диапазон minBet–maxBet текущей темы.
const CHIP_DENOMINATIONS = [5, 10, 25, 50, 100, 250, 500, 1000];

function getChipOptions(minBet: number, maxBet: number) {
  const options = CHIP_DENOMINATIONS.filter((v) => v >= minBet && v <= maxBet);
  return options.length > 0 ? options : [minBet, maxBet];
}

const TICK_MS = 80; // как часто "мигают" символы во время прокрута
const BASE_SPIN_MS = 500; // через сколько после ответа сервера встаёт первый барабан
const COLUMN_STAGGER_MS = 220; // насколько позже останавливается каждый следующий барабан

type Props = {
  variant: SlotVariant;
  initialBalance: number | null; // null — игрок не вошёл
};

export function SlotMachine({ variant, initialBalance }: Props) {
  const [balance, setBalance] = useState(initialBalance);
  const [bet, setBet] = useState(variant.minBet);
  const [grid, setGrid] = useState<SlotSymbol[][]>(() => initialGrid(variant));
  const [lockedColumns, setLockedColumns] = useState<boolean[]>(() =>
    Array(variant.columns).fill(true)
  );
  const [spinning, setSpinning] = useState(false);
  const roundKey = useRoundKey();
  const [message, setMessage] = useState<{ text: string; win: boolean } | null>(
    null
  );
  // Ряды, которые сыграли в последнем спине, — их подсвечиваем.
  const [winningRows, setWinningRows] = useState<number[]>([]);
  // Был ли хоть один спин: анимация «остановки» барабана нужна только после него.
  const [spunOnce, setSpunOnce] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chips = getChipOptions(variant.minBet, variant.maxBet);

  function stopTicking() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
  }

  // На случай ухода со страницы посреди анимации.
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  async function spin() {
    if (spinning || balance === null) return;
    if (balance < bet) {
      setMessage({ text: "Недостаточно фишек", win: false });
      return;
    }

    setSpinning(true);
    setSpunOnce(true);
    setMessage(null);
    setWinningRows([]);
    setBalance(balance - bet); // ставка списывается сразу, как в настоящем автомате
    setLockedColumns(Array(variant.columns).fill(false));

    // 1. Пока сервер считает итог, все барабаны мигают.
    intervalRef.current = setInterval(() => {
      setGrid((current) =>
        current.map((row) =>
          row.map(() => pickSymbol(variant.symbols, flickerRandomInt))
        )
      );
    }, TICK_MS);

    // 2. Сервер проверяет ставку, крутит барабаны и меняет баланс в кошельке.
    const key = roundKey.keyFor([variant.id, bet]);
    let result: SlotsResult | null = null;
    try {
      result = await spinSlots(variant.id, bet, key);
      if (!result.retryable) roundKey.finish(key);
    } catch {
      result = null;
    }

    if (!result || !result.ok || !result.grid) {
      // Ставка не прошла: останавливаемся и возвращаем баланс как был.
      stopTicking();
      setLockedColumns(Array(variant.columns).fill(true));
      setBalance(result?.balance ?? balance);
      setMessage({
        text: result?.message ?? "Нет связи с сервером. Попробуй ещё раз.",
        win: false,
      });
      setSpinning(false);
      return;
    }

    // 3. Итог известен: останавливаем барабаны по очереди слева направо.
    // const — чтобы внутри таймера TypeScript точно знал, что итог не null.
    const final = result;
    const finalGrid = result.grid;
    stopTicking();
    const startedAt = Date.now();

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;

      const newLocked = Array.from({ length: variant.columns }, (_, col) => {
        const stopAt = BASE_SPIN_MS + col * COLUMN_STAGGER_MS;
        return elapsed >= stopAt;
      });
      setLockedColumns(newLocked);

      setGrid((current) =>
        current.map((row, rowIndex) =>
          row.map((_, colIndex) =>
            newLocked[colIndex]
              ? finalGrid[rowIndex][colIndex]
              : pickSymbol(variant.symbols, flickerRandomInt)
          )
        )
      );

      if (newLocked.every(Boolean)) {
        stopTicking();
        // Выигрышная линия — ряд из одинаковых символов.
        setWinningRows(
          finalGrid
            .map((row, index) => (row.every((s) => s.icon === row[0].icon) ? index : -1))
            .filter((index) => index >= 0)
        );
        setBalance(final.balance);
        setMessage({ text: final.message, win: final.payout > 0 });
        setSpinning(false);
      }
    }, TICK_MS);
  }

  return (
    // Корпус автомата: тёмный металл с золотой окантовкой
    <div className="mx-auto max-w-2xl rounded-[2rem] border-2 border-gold/40 bg-gradient-to-b from-surface-2 via-surface to-bg p-5 shadow-[0_30px_60px_-20px_rgb(0_0_0_/_0.8),inset_0_1px_0_rgb(255_255_255_/_0.06)] md:p-8">
      {/* «Гирлянда» лампочек сверху, как на настоящем автомате */}
      <div aria-hidden className="mb-5 flex justify-center gap-2.5">
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full bg-gold ${spinning ? "animate-pulse" : "opacity-60"}`}
            style={{ animationDelay: `${(i % 2) * 0.5}s` }}
          />
        ))}
      </div>

      {/* Табло баланса/ставки */}
      <div className="mb-6 flex items-center justify-between rounded-xl border border-line bg-black/40 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">
            Баланс
          </p>
          <p className="font-display text-2xl font-bold text-gold">
            {balance === null ? "—" : formatChips(balance)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-widest text-muted">
            Ставка
          </p>
          <p className="font-display text-2xl font-bold text-gold">{bet}</p>
        </div>
      </div>

      {/* Окно с барабанами. Столбец размыт и мелькает, пока не остановился —
          это и есть анимация прокрута. */}
      <div className="mx-auto w-fit rounded-2xl bg-black/70 p-3 shadow-inner ring-2 ring-gold/30">
        <div
          className="grid gap-1.5 md:gap-2"
          style={{
            gridTemplateColumns: `repeat(${variant.columns}, minmax(0, 1fr))`,
          }}
        >
          {grid.flatMap((row, rowIndex) =>
            row.map((symbol, colIndex) => {
              const rolling = spinning && !lockedColumns[colIndex];
              const winning = !spinning && winningRows.includes(rowIndex);

              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-b from-white to-neutral-300 text-xl shadow-[inset_0_-3px_6px_rgb(0_0_0_/_0.2)] md:h-16 md:w-16 md:text-3xl ${
                    rolling
                      ? "-translate-y-0.5 opacity-80 blur-[1.5px]"
                      : spunOnce
                        ? "animate-dice-land"
                        : ""
                  } ${winning ? "animate-win-glow ring-2 ring-gold" : ""}`}
                >
                  {symbol.icon}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-6 flex min-h-7 items-center justify-center">
        {message && (
          <p
            className={`text-center font-semibold ${
              message.win ? "animate-win-pop text-lg text-win" : "text-loss"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>

      {/* Фишки для выбора ставки */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {chips.map((value) => (
          <Chip
            key={value}
            value={value}
            selected={value === bet}
            disabled={spinning}
            onClick={() => setBet(value)}
          />
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        {balance === null ? (
          <Link href="/login" className={buttonClass({ size: "lg" })}>
            Войти, чтобы играть
          </Link>
        ) : (
          <button
            type="button"
            onClick={spin}
            disabled={spinning || balance < bet}
            className={buttonClass({ size: "lg", className: "min-w-48" })}
          >
            {spinning ? "Крутим..." : "Крутить"}
          </button>
        )}
      </div>
    </div>
  );
}
