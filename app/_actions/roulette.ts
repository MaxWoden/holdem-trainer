"use server";

import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { slugSchema } from "@/lib/schemas";
import { playRound } from "@/lib/game-play-api";
import { colorLabel, type RouletteBet } from "@/lib/roulette";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type RouletteResult = GameResultBase & {
  number: number | null;
  totalBet: number;
};

export async function spinRoulette(
  slug: string,
  bets: RouletteBet[],
  idempotencyKey: string,
): Promise<RouletteResult> {
  const fail = (message: string, retryable = false): RouletteResult => ({
    ok: false, message, retryable, payout: 0, balance: null, number: null, totalBet: 0,
  });

  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(parsedSlug.data);
  if (!game || game.type !== "roulette") return fail("Игра не найдена");

  const play = await playRound({ game: "roulette", bets }, idempotencyKey);
  if (!play.ok) return fail(play.message, play.retryable);

  const { outcome, amountCents, payoutCents, balanceCents } = play.round;
  if (outcome.game !== "roulette") return fail("Некорректный результат ставки", true);

  const label = `${outcome.number}, ${colorLabel(outcome.number)}`;
  refresh();

  return {
    ok: true,
    message: payoutCents > 0
      ? `${label}. Выигрыш ${formatChips(payoutCents)} фишек!`
      : `${label}. Ставка ${formatChips(amountCents)} не сыграла.`,
    payout: payoutCents,
    balance: balanceCents,
    number: outcome.number,
    totalBet: amountCents,
  };
}
