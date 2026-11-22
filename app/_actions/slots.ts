"use server";

import { refresh } from "next/cache";
import { amountSchemaFor } from "@/lib/schemas";
import { getSlotVariant, type SlotSymbol } from "@/lib/slot-variants";
import { playRound } from "@/lib/game-play-api";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type SlotsResult = GameResultBase & {
  grid: SlotSymbol[][] | null;
};

export async function spinSlots(
  variantId: string,
  bet: number,
  idempotencyKey: string,
): Promise<SlotsResult> {
  const fail = (message: string, retryable = false): SlotsResult => ({
    ok: false, message, retryable, payout: 0, balance: null, grid: null,
  });

  const variant = getSlotVariant(variantId);
  if (!variant) return fail("Автомат не найден");

  const amount = amountSchemaFor(variant).safeParse(bet);
  if (!amount.success) return fail(amount.error.issues[0].message);
  const play = await playRound(
    { game: "slots", variantId: variant.id, amountCents: amount.data },
    idempotencyKey,
  );
  if (!play.ok) return fail(play.message, play.retryable);

  const { outcome, payoutCents, balanceCents } = play.round;
  if (outcome.game !== "slots") return fail("Некорректный результат ставки", true);

  refresh();

  return {
    ok: true,
    message: payoutCents > 0
      ? `Выигрыш! +${formatChips(payoutCents)} фишек`
      : "Не повезло. Попробуй ещё раз.",
    payout: payoutCents,
    balance: balanceCents,
    grid: outcome.grid,
  };
}
