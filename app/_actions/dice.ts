"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { getCurrentUser } from "@/lib/auth";
import { amountSchemaFor, slugSchema } from "@/lib/schemas";
import { getPayout } from "@/lib/dice";
import { getBalance, settleBet } from "@/lib/wallet";
import { recordWin } from "@/lib/feed";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type DiceResult = GameResultBase & {
  dice: [number, number] | null;
};

const diceBetSchema = z.enum(["even", "odd", "sum"], {
  error: "Выбери, на что ставишь",
});

const diceTargetSchema = z.coerce
  .number({ error: "Выбери сумму" })
  .int()
  .min(2, "Сумма от 2 до 12")
  .max(12, "Сумма от 2 до 12");

export async function rollDice(
  prevState: DiceResult,
  formData: FormData,
): Promise<DiceResult> {
  const fail = (message: string): DiceResult => ({
    ok: false,
    message,
    dice: null,
    payout: 0,
    balance: null,
  });

  const user = await getCurrentUser();
  if (!user) return fail("Войди, чтобы играть");

  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(slug.data);
  if (!game || game.type !== "dice") return fail("Игра не найдена");

  const amount = amountSchemaFor(game).safeParse(formData.get("amount"));
  if (!amount.success) return fail(amount.error.issues[0].message);

  const bet = diceBetSchema.safeParse(formData.get("bet"));
  if (!bet.success) return fail(bet.error.issues[0].message);

  // Сумма нужна только для ставки на точную сумму.
  let target: number | null = null;
  if (bet.data === "sum") {
    const parsedTarget = diceTargetSchema.safeParse(formData.get("target"));
    if (!parsedTarget.success) return fail(parsedTarget.error.issues[0].message);
    target = parsedTarget.data;
  }

  if (amount.data > (await getBalance(user.id))) {
    return fail("Недостаточно фишек");
  }

  // Бросок ТОЛЬКО на сервере: результат из браузера можно было бы подделать.
  // randomInt(1, 7) даёт число от 1 до 6 (верхняя граница не входит).
  const dice: [number, number] = [randomInt(1, 7), randomInt(1, 7)];
  const sum = dice[0] + dice[1];
  const payout = getPayout(bet.data, target, dice, amount.data);

  // Списать ставку и начислить выигрыш одной операцией.
  const settled = await settleBet(user.id, amount.data, payout);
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
        ? `Выпало ${sum}. Выигрыш ${formatChips(payout)} фишек!`
        : `Выпало ${sum}. Ставка ${formatChips(amount.data)} не сыграла.`,
    dice,
    payout,
    balance: settled.balance,
  };
}
