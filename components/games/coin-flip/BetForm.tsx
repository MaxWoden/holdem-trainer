"use client";

import { useActionState, useState } from "react";
import { flipCoin, type CoinFlipResult } from "@/app/_actions/coin-flip";
import { COIN_MULTIPLIER, SIDE_LABELS, type CoinSide } from "@/lib/coin-flip";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { prefersReducedMotion, wait } from "@/lib/motion";
import { FLIP_MS } from "./Coin";
import { useRoundKey } from "@/lib/use-round-key";

const initialState: CoinFlipResult = {
  ok: false,
  message: "",
  amount: 0,
  side: null,
  result: null,
  payout: 0,
  balance: null,
};

const SIDES: CoinSide[] = ["heads", "tails"];

export function BetForm({
  slug,
  minBet,
  maxBet,
  onOptimisticBet,
  onFlip,
  onBetConfirmed,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
  onOptimisticBet: (bet: { amount: number; side: CoinSide }) => void;
  onFlip: (side: CoinSide, reduceMotion: boolean) => void;
  onBetConfirmed: (result: CoinFlipResult) => void;
}) {
  // Управляемые поля: после экшена React сбрасывает обычные поля формы,
  // а выбор стороны и ставку хочется сохранить между бросками.
  const [side, setSide] = useState<CoinSide>("heads");
  const [amount, setAmount] = useState(String(minBet));
  const roundKey = useRoundKey();

  const [state, formAction] = useActionState(
    async (prevState: CoinFlipResult, formData: FormData) => {
      // 1. Сразу показываем ставку в истории (до ответа сервера).
      onOptimisticBet({
        amount: Number(formData.get("amount")),
        side: formData.get("side") === "tails" ? "tails" : "heads",
      });

      // 2. Сервер проверяет вход и ставку и бросает монету.
      const key = roundKey.keyFor([formData.get("slug"), formData.get("amount"), formData.get("side")]);
      formData.set("idempotencyKey", key);
      const result = await flipCoin(prevState, formData);
      if (!result.retryable) roundKey.finish(key);

      if (result.ok && result.result) {
        // 3. Сервер решил, какой стороной ляжет монета, — запускаем переворот.
        // Это обновление после await, оно не ждёт конца экшена и видно сразу.
        const reduceMotion = prefersReducedMotion();
        onFlip(result.result, reduceMotion);

        // 4. Ждём, пока монета упадёт: итог показываем только после этого.
        // Всё это время экшен «в процессе», и кнопка пишет «Бросаем...».
        await wait(reduceMotion ? 0 : FLIP_MS);

        // 5. Фиксируем бросок в настоящей истории.
        onBetConfirmed(result);
      }

      return result;
    },
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6"
    >
      <input type="hidden" name="slug" value={slug} />

      <fieldset>
        <legend className="mb-2 text-sm text-muted">
          На что ставишь (выигрыш ×{COIN_MULTIPLIER})
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {SIDES.map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-lg border px-4 py-3 text-center font-semibold transition-colors ${
                side === value
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-line hover:border-gold/50"
              }`}
            >
              <input
                type="radio"
                name="side"
                value={value}
                checked={side === value}
                onChange={() => setSide(value)}
                className="sr-only"
              />
              {SIDE_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>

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

      <SubmitButton pendingText="Бросаем...">Бросить монету</SubmitButton>

      {state.message && (
        <p
          className={`text-sm font-semibold ${
            state.payout > 0 ? "animate-win-pop text-win" : "text-loss"
          }`}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
