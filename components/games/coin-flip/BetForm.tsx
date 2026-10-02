"use client";

import { useActionState } from "react";
import { placeBet, type BetResult } from "@/app/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

const initialState: BetResult = { ok: false, message: "", amount: 0 };

export function BetForm({
  slug,
  minBet,
  maxBet,
  onOptimisticBet,
  onBetConfirmed,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
  onOptimisticBet: (amount: number) => void;
  onBetConfirmed: (amount: number) => void;
}) {
  const [state, formAction] = useActionState(
    async (prevState: BetResult, formData: FormData) => {
      // 1. Сразу показываем ставку в списке (до ответа сервера).
      onOptimisticBet(Number(formData.get("amount")));

      // 2. Ждём настоящий ответ сервера.
      const result = await placeBet(prevState, formData);

      // 3. Если сервер принял ставку, фиксируем её в настоящем списке.
      if (result.ok) onBetConfirmed(result.amount);

      return result;
    },
    initialState,
  );

  return (
    <form
      action={formAction}
      className="flex max-w-sm flex-col gap-3 rounded-card border border-line bg-surface p-6"
    >
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="amount" className="text-sm text-muted">
        Ставка, фишек ({minBet}–{maxBet})
      </label>
      <input
        id="amount"
        name="amount"
        type="number"
        min={minBet}
        max={maxBet}
        step={1}
        required
        className="rounded-lg border border-line bg-bg px-4 py-2 text-ink"
      />
      <SubmitButton pendingText="Ставим...">Поставить</SubmitButton>
      {state.message && (
        <p className={state.ok ? "text-sm text-gold" : "text-sm text-red-400"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
