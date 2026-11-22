"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { spinRoulette, type RouletteResult } from "@/app/_actions/roulette";
import { useRoundKey } from "@/lib/use-round-key";
import {
  betKey,
  colorOf,
  rotationToShow,
  type BetSpot,
  type RouletteBet,
} from "@/lib/roulette";
import { formatChips } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion";
import { RouletteWheel } from "./RouletteWheel";
import { RouletteBoard } from "./RouletteBoard";
import { Chip } from "@/components/ui/Chip";

const SPIN_MS = 4500; // сколько крутится колесо
const EXTRA_TURNS = 5; // полных оборотов перед остановкой

// Номиналы фишек на столе (цвета задаёт компонент Chip).
const CHIPS = [5, 10, 25, 50, 100];

const HISTORY_BG = {
  red: "bg-red-700",
  black: "bg-neutral-900 ring-1 ring-white/20",
  green: "bg-emerald-700",
} as const;

type Props = {
  slug: string;
  minBet: number;
  maxBet: number;
  initialBalance: number | null; // null — игрок не вошёл
};

export function RouletteGame({ slug, minBet, maxBet, initialBalance }: Props) {
  const [balance, setBalance] = useState(initialBalance);
  const [chip, setChip] = useState(CHIPS[0]);
  const [bets, setBets] = useState<Record<string, RouletteBet>>({});
  const [lastBets, setLastBets] = useState<RouletteBet[]>([]);
  const [rotation, setRotation] = useState(0);
  const [durationMs, setDurationMs] = useState(SPIN_MS);
  const [spinning, setSpinning] = useState(false);
  const roundKey = useRoundKey();
  const [winning, setWinning] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [message, setMessage] = useState<{ text: string; win: boolean } | null>(
    null
  );

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // На случай ухода со страницы, пока крутится колесо.
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const betList = Object.values(bets);
  const totalBet = betList.reduce((sum, bet) => sum + bet.amount, 0);

  function placeChip(spot: BetSpot) {
    if (spinning) return;
    if (totalBet + chip > maxBet) {
      setMessage({ text: `Максимум за спин — ${formatChips(maxBet)} фишек`, win: false });
      return;
    }

    setMessage(null);
    setWinning(null);
    // Фишки на одном месте складываются: 10 + 10 на «Красное» = 20.
    setBets((current) => {
      const key = betKey(spot);
      const already = current[key]?.amount ?? 0;
      return { ...current, [key]: { ...spot, amount: already + chip } };
    });
  }

  function repeatLastBets() {
    const repeated: Record<string, RouletteBet> = {};
    for (const bet of lastBets) repeated[betKey(bet)] = bet;
    setBets(repeated);
    setMessage(null);
    setWinning(null);
  }

  async function spin() {
    if (spinning || balance === null) return;
    if (betList.length === 0) {
      setMessage({ text: "Выбери фишку и кликни по полю, чтобы сделать ставку", win: false });
      return;
    }
    if (totalBet < minBet) {
      setMessage({ text: `Минимум за спин — ${minBet} фишек`, win: false });
      return;
    }
    if (totalBet > balance) {
      setMessage({ text: "Недостаточно фишек", win: false });
      return;
    }

    setSpinning(true);
    setMessage(null);
    setWinning(null);

    // 1. Сервер проверяет ставки, крутит колесо и меняет баланс в кошельке.
    const key = roundKey.keyFor([slug, betList]);
    let result: RouletteResult | null = null;
    try {
      result = await spinRoulette(slug, betList, key);
      if (!result.retryable) roundKey.finish(key);
    } catch {
      result = null;
    }

    if (!result || !result.ok || result.number === null) {
      setMessage({
        text: result?.message ?? "Нет связи с сервером. Попробуй ещё раз.",
        win: false,
      });
      setSpinning(false);
      return;
    }

    // const — чтобы внутри таймера TypeScript точно знал, что итог не null.
    const final = result;
    const number = result.number;

    // 2. Число известно: крутим колесо так, чтобы оно встало под стрелку.
    // Если в системе отключены анимации, ставим колесо на место сразу.
    const reduceMotion = prefersReducedMotion();
    const duration = reduceMotion ? 0 : SPIN_MS;

    setBalance(balance - totalBet); // ставки уходят со счёта, пока колесо крутится
    setDurationMs(duration);
    setRotation((current) =>
      rotationToShow(current, number, reduceMotion ? 0 : EXTRA_TURNS)
    );

    // 3. Когда колесо остановилось — показываем итог и убираем фишки со стола.
    timeoutRef.current = setTimeout(() => {
      setWinning(number);
      setHistory((current) => [number, ...current].slice(0, 12));
      setBalance(final.balance);
      setMessage({ text: final.message, win: final.payout > 0 });
      setLastBets(betList);
      setBets({});
      setSpinning(false);
    }, duration);
  }

  return (
    <div className="grid gap-8 rounded-card border border-line bg-surface p-6 md:p-8 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Колесо и история */}
      <div className="flex flex-col items-center gap-6">
        <RouletteWheel rotation={rotation} durationMs={durationMs} />

        <div className="w-full">
          <p className="mb-2 text-xs uppercase tracking-widest text-muted">
            Последние числа
          </p>
          {history.length === 0 ? (
            <p className="text-sm text-muted">Пока не было спинов.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {history.map((n, index) => (
                <span
                  key={index}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                    HISTORY_BG[colorOf(n)]
                  } ${index === 0 ? "ring-2 ring-gold" : ""}`}
                >
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Табло, поле, фишки и кнопки */}
      <div className="min-w-0 space-y-5">
        <div className="flex items-center justify-between rounded-lg border border-line bg-surface-2 px-6 py-4">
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
              На столе
            </p>
            <p className="font-display text-2xl font-bold text-gold">
              {formatChips(totalBet)}
            </p>
          </div>
        </div>

        <RouletteBoard
          bets={bets}
          onPlace={placeChip}
          disabled={spinning || balance === null}
          winning={winning}
        />

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">Фишка:</span>
          {CHIPS.map((value) => (
            <Chip
              key={value}
              value={value}
              selected={chip === value}
              disabled={spinning}
              onClick={() => setChip(value)}
            />
          ))}
        </div>

        {message && (
          <p
            className={`font-semibold ${
              message.win ? "animate-win-pop text-lg text-win" : "text-loss"
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {balance === null ? (
            <Link
              href="/login"
              className="rounded-full bg-gold px-10 py-3 font-display font-bold text-bg transition-colors hover:bg-gold-strong"
            >
              Войти, чтобы играть
            </Link>
          ) : (
            <button
              type="button"
              onClick={spin}
              disabled={spinning}
              className="rounded-full bg-gold px-10 py-3 font-display font-bold text-bg transition-colors hover:bg-gold-strong disabled:opacity-50"
            >
              {spinning ? "Колесо крутится..." : "Крутить"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setBets({})}
            disabled={spinning || betList.length === 0}
            className="rounded-full border border-line px-6 py-3 text-sm transition-colors hover:border-gold hover:text-gold disabled:opacity-40"
          >
            Очистить
          </button>
          <button
            type="button"
            onClick={repeatLastBets}
            disabled={spinning || lastBets.length === 0}
            className="rounded-full border border-line px-6 py-3 text-sm transition-colors hover:border-gold hover:text-gold disabled:opacity-40"
          >
            Повторить ставку
          </button>
        </div>
      </div>
    </div>
  );
}
