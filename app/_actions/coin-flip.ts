"use server";

import { z } from "zod";
import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { amountSchemaFor, slugSchema } from "@/lib/schemas";
import { playRound } from "@/lib/game-play-api";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";
import { SIDE_LABELS, type CoinSide } from "@/lib/coin-flip";

export type CoinFlipResult = GameResultBase & {
  amount: number;
  side: CoinSide | null;
  result: CoinSide | null;
};

const sideSchema = z.enum(["heads", "tails"], { error: "Выбери сторону монеты" });

export async function flipCoin(
  _previousState: CoinFlipResult,
  formData: FormData,
): Promise<CoinFlipResult> {
  const fail = (message: string, retryable = false): CoinFlipResult => ({
    ok: false, message, retryable, amount: 0, side: null, result: null, payout: 0, balance: null,
  });

  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(slug.data);
  if (!game || game.type !== "coin-flip") return fail("Игра не найдена");

  const amount = amountSchemaFor(game).safeParse(formData.get("amount"));
  if (!amount.success) return fail(amount.error.issues[0].message);

  const side = sideSchema.safeParse(formData.get("side"));
  if (!side.success) return fail(side.error.issues[0].message);

  const play = await playRound(
    { game: "coin-flip", amountCents: amount.data, side: side.data },
    formData.get("idempotencyKey"),
  );
  if (!play.ok) return fail(play.message, play.retryable);

  const { outcome, amountCents, payoutCents, balanceCents } = play.round;
  if (outcome.game !== "coin-flip") return fail("Некорректный результат ставки", true);

  refresh();

  return {
    ok: true,
    message: payoutCents > 0
      ? `${SIDE_LABELS[outcome.result]}! Выигрыш ${formatChips(payoutCents)} фишек`
      : `${SIDE_LABELS[outcome.result]}. Ставка ${formatChips(amountCents)} не сыграла`,
    amount: amountCents,
    side: outcome.side,
    result: outcome.result,
    payout: payoutCents,
    balance: balanceCents,
  };
}
