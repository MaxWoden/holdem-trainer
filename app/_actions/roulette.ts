"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { getCurrentUser } from "@/lib/auth";
import { getBalance, settleBet } from "@/lib/wallet";
import { recordWin } from "@/lib/feed";
import { amountSchemaFor, slugSchema } from "@/lib/schemas";
import {
  calcRoulettePayout,
  colorLabel,
  type RouletteBet,
} from "@/lib/roulette";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type RouletteResult = GameResultBase & {
  number: number | null; // выпавшее число; null — спина не было
  totalBet: number;
};

const chipAmount = z.number().int().positive();

// Каждая ставка должна подходить под одну из трёх форм. Лишние поля zod
// отбросит, а неизвестный тип ставки или число вне поля — отклонит.
const betSchema = z.union([
  z.object({
    type: z.literal("number"),
    value: z.number().int().min(0).max(36),
    amount: chipAmount,
  }),
  z.object({
    type: z.enum(["red", "black", "even", "odd", "low", "high"]),
    amount: chipAmount,
  }),
  z.object({
    type: z.enum(["dozen", "column"]),
    value: z.number().int().min(1).max(3),
    amount: chipAmount,
  }),
]);

const betsSchema = z.array(betSchema).min(1).max(60);

// Вызывается из обработчика клика, со списком всех фишек на поле.
export async function spinRoulette(
  slug: string,
  bets: RouletteBet[],
): Promise<RouletteResult> {
  const fail = (message: string): RouletteResult => ({
    ok: false,
    message,
    payout: 0,
    balance: null,
    number: null,
    totalBet: 0,
  });

  const user = await getCurrentUser();
  if (!user) return fail("Войди, чтобы играть");

  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(parsedSlug.data);
  if (!game || game.type !== "roulette") return fail("Игра не найдена");

  const parsedBets = betsSchema.safeParse(bets);
  if (!parsedBets.success) return fail("Некорректная ставка");

  // Лимиты стола — на сумму всех фишек за один спин.
  const totalBet = parsedBets.data.reduce((sum, bet) => sum + bet.amount, 0);
  const total = amountSchemaFor(game).safeParse(totalBet);
  if (!total.success) return fail(total.error.issues[0].message);

  if (total.data > (await getBalance(user.id))) {
    return fail("Недостаточно фишек");
  }

  // Спин ТОЛЬКО на сервере: randomInt(0, 37) даёт число от 0 до 36.
  const number = randomInt(0, 37);
  const payout = calcRoulettePayout(parsedBets.data, number);

  // Списать все ставки и начислить выигрыш одной операцией.
  const settled = await settleBet(user.id, total.data, payout);
  if (!settled.ok) return fail("Недостаточно фишек");

  // Выигрыш попадает в ленту на главной.
  if (payout > 0) {
    await recordWin({ userName: user.name, gameTitle: game.title, payout });
  }

  // Перерисовать текущую страницу: шапка покажет новый баланс.
  refresh();

  return {
    ok: true,
    message:
      payout > 0
        ? `${number}, ${colorLabel(number)}. Выигрыш ${formatChips(payout)} фишек!`
        : `${number}, ${colorLabel(number)}. Ставка ${formatChips(total.data)} не сыграла.`,
    payout,
    balance: settled.balance,
    number,
    totalBet: total.data,
  };
}
