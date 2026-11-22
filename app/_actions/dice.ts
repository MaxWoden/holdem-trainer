"use server";

import { z } from "zod";
import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { amountSchemaFor, slugSchema } from "@/lib/schemas";
import { playRound } from "@/lib/game-play-api";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type DiceResult = GameResultBase & {
  dice: [number, number] | null;
};

const diceBetSchema = z.enum(["even", "odd", "sum"], { error: "Выбери, на что ставишь" });
const diceTargetSchema = z.coerce.number({ error: "Выбери сумму" })
  .int().min(2, "Сумма от 2 до 12").max(12, "Сумма от 2 до 12");

export async function rollDice(
  _previousState: DiceResult,
  formData: FormData,
): Promise<DiceResult> {
  const fail = (message: string, retryable = false): DiceResult => ({
    ok: false, message, retryable, dice: null, payout: 0, balance: null,
  });

  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(slug.data);
  if (!game || game.type !== "dice") return fail("Игра не найдена");

  const amount = amountSchemaFor(game).safeParse(formData.get("amount"));
  if (!amount.success) return fail(amount.error.issues[0].message);

  const bet = diceBetSchema.safeParse(formData.get("bet"));
  if (!bet.success) return fail(bet.error.issues[0].message);

  let target: number | undefined;
  if (bet.data === "sum") {
    const parsedTarget = diceTargetSchema.safeParse(formData.get("target"));
    if (!parsedTarget.success) return fail(parsedTarget.error.issues[0].message);
    target = parsedTarget.data;
  }

  const play = await playRound(
    { game: "dice", amountCents: amount.data, bet: bet.data, target },
    formData.get("idempotencyKey"),
  );
  if (!play.ok) return fail(play.message, play.retryable);

  const { outcome, amountCents, payoutCents, balanceCents } = play.round;
  if (outcome.game !== "dice") return fail("Некорректный результат ставки", true);

  const sum = outcome.dice[0] + outcome.dice[1];
  refresh();

  return {
    ok: true,
    message: payoutCents > 0
      ? `Выпало ${sum}. Выигрыш ${formatChips(payoutCents)} фишек!`
      : `Выпало ${sum}. Ставка ${formatChips(amountCents)} не сыграла.`,
    dice: outcome.dice,
    payout: payoutCents,
    balance: balanceCents,
  };
}
