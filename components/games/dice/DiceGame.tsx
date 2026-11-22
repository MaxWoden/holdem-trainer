"use client";

import { useActionState, useEffect, useState } from "react";
import { rollDice, type DiceResult } from "@/app/_actions/dice";
import {
  PARITY_MULTIPLIER,
  SUM_MULTIPLIERS,
  type DiceBet,
} from "@/lib/dice";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { prefersReducedMotion, wait } from "@/lib/motion";
import { Die } from "./Die";
import { useRoundKey } from "@/lib/use-round-key";

// Минимальное время, сколько кубики катятся по столу.
const ROLL_MS = 900;

const randomFace = () => Math.floor(Math.random() * 6) + 1;

const initialState: DiceResult = {
  ok: false,
  message: "",
  dice: null,
  payout: 0,
  balance: null,
};

const BET_OPTIONS: { value: DiceBet; label: string; hint: string }[] = [
  { value: "even", label: "Чёт", hint: `×${PARITY_MULTIPLIER}` },
  { value: "odd", label: "Нечет", hint: `×${PARITY_MULTIPLIER}` },
  { value: "sum", label: "Точная сумма", hint: "×5 … ×30" },
];

const SUMS = Object.keys(SUM_MULTIPLIERS).map(Number);

export function DiceGame({
  slug,
  minBet,
  maxBet,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
}) {
  const roundKey = useRoundKey();

  // Обёртка над экшеном: ждём и ответ сервера, и минимальное время броска.
  // Пока она работает, isPending = true — в это время кубики катятся.
  const [state, formAction, isPending] = useActionState(
    async (prevState: DiceResult, formData: FormData) => {
      const key = roundKey.keyFor([
        formData.get("slug"), formData.get("amount"), formData.get("bet"), formData.get("target"),
      ]);
      formData.set("idempotencyKey", key);
      const [result] = await Promise.all([
        rollDice(prevState, formData),
        wait(prefersReducedMotion() ? 0 : ROLL_MS),
      ]);
      if (!result.retryable) roundKey.finish(key);
      return result;
    },
    initialState,
  );

  // Пока кубики катятся, их грани мелькают. Это только картинка:
  // настоящий результат пришлёт сервер.
  const [tumbling, setTumbling] = useState<[number, number]>([3, 4]);
  useEffect(() => {
    if (!isPending) return;
    const timer = setInterval(() => {
      setTumbling([randomFace(), randomFace()]);
    }, 90);
    return () => clearInterval(timer);
  }, [isPending]);

  const shownDice = isPending ? tumbling : state.dice;

  // Поля управляемые (через useState): после экшена React сбрасывает
  // обычные поля формы, а ставку и выбор хочется сохранить между бросками.
  const [bet, setBet] = useState<DiceBet>("even");
  const [target, setTarget] = useState("7");
  const [amount, setAmount] = useState(String(minBet));


  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        action={formAction}
        className="order-2 flex flex-col gap-5 rounded-card border border-line bg-surface p-6 md:order-1"
      >
        <input type="hidden" name="slug" value={slug} />

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm text-muted">На что ставишь</legend>
          {BET_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-2 transition-colors ${
                bet === option.value
                  ? "border-gold bg-gold/10"
                  : "border-line hover:border-gold/50"
              }`}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="bet"
                  value={option.value}
                  checked={bet === option.value}
                  onChange={() => setBet(option.value)}
                  className="accent-gold"
                />
                {option.label}
              </span>
              <span className="text-xs text-gold">{option.hint}</span>
            </label>
          ))}
        </fieldset>

        {bet === "sum" && (
          <label className="flex flex-col gap-2 text-sm text-muted">
            Сумма двух костей
            <select
              name="target"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="rounded-lg border border-line bg-bg px-4 py-2 text-ink"
            >
              {SUMS.map((sum) => (
                <option key={sum} value={sum}>
                  {sum} (×{SUM_MULTIPLIERS[sum]})
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-2 text-sm text-muted">
          Ставка, фишек ({minBet}–{maxBet})
          <input
            name="amount"
            type="number"
            min={minBet}
            max={maxBet}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-line bg-bg px-4 py-2 text-ink"
          />
        </label>

        <SubmitButton pendingText="Бросаем...">Бросить кости</SubmitButton>
      </form>

      {/* Игровой стол: кубики на сукне */}
      <div className="felt order-1 flex min-h-80 flex-col items-center justify-center gap-5 rounded-card border-4 border-wood p-6 text-center shadow-inner md:order-2">
        {shownDice ? (
          <>
            <div className="flex gap-6">
              {/* key меняется с каждым новым результатом — кубики заново «приземляются» */}
              <Die
                key={isPending ? "a-rolling" : `a-${state.message}`}
                value={shownDice[0]}
                className={isPending ? "animate-dice-tumble" : "animate-dice-land"}
              />
              <Die
                key={isPending ? "b-rolling" : `b-${state.message}`}
                value={shownDice[1]}
                className={
                  isPending
                    ? "animate-dice-tumble [animation-delay:0.12s]"
                    : "animate-dice-land [animation-delay:0.08s]"
                }
              />
            </div>
            <p className="font-display text-2xl font-bold text-white">
              {isPending ? "Кубики катятся..." : `Сумма: ${shownDice[0] + shownDice[1]}`}
            </p>
          </>
        ) : (
          <p className="text-white/70">Выбери ставку и брось кости.</p>
        )}

        {!isPending && state.message && (
          <p
            className={`rounded-full bg-black/40 px-4 py-2 font-semibold ${
              state.payout > 0 ? "animate-win-pop text-win" : "text-loss"
            }`}
          >
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
}
