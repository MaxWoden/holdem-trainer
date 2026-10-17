"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { refresh } from "next/cache";
import { getGameBySlug } from "@/lib/games";
import { getCurrentUser } from "@/lib/auth";
import { amountSchemaFor, slugSchema } from "@/lib/schemas";
import { getBalance, settleBet } from "@/lib/wallet";
import { recordWin } from "@/lib/feed";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";
import { COIN_MULTIPLIER, SIDE_LABELS, type CoinSide } from "@/lib/coin-flip";

export type CoinFlipResult = GameResultBase & {
  amount: number;
  side: CoinSide | null; // на что поставил игрок
  result: CoinSide | null; // что выпало
};

const sideSchema = z.enum(["heads", "tails"], {
  error: "Выбери сторону монеты",
});

export async function flipCoin(
  prevState: CoinFlipResult,
  formData: FormData,
): Promise<CoinFlipResult> {
  const fail = (message: string): CoinFlipResult => ({
    ok: false,
    message,
    amount: 0,
    side: null,
    result: null,
    payout: 0,
    balance: null,
  });

  // Server Action — публичный POST-эндпоинт, proxy его не защищает.
  // Поэтому вход проверяем внутри каждого экшена.
  const user = await getCurrentUser();
  if (!user) return fail("Войди, чтобы делать ставки");

  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) return fail("Некорректный запрос");

  const game = await getGameBySlug(slug.data);
  if (!game || game.type !== "coin-flip") return fail("Игра не найдена");

  const amount = amountSchemaFor(game).safeParse(formData.get("amount"));
  if (!amount.success) return fail(amount.error.issues[0].message);

  const side = sideSchema.safeParse(formData.get("side"));
  if (!side.success) return fail(side.error.issues[0].message);

  if (amount.data > (await getBalance(user.id))) {
    return fail("Недостаточно фишек");
  }

  // Бросок ТОЛЬКО на сервере. randomInt(0, 2) даёт 0 или 1.
  const result: CoinSide = randomInt(0, 2) === 0 ? "heads" : "tails";
  const payout = side.data === result ? amount.data * COIN_MULTIPLIER : 0;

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
        ? `${SIDE_LABELS[result]}! Выигрыш ${formatChips(payout)} фишек`
        : `${SIDE_LABELS[result]}. Ставка ${formatChips(amount.data)} не сыграла`,
    amount: amount.data,
    side: side.data,
    result,
    payout,
    balance: settled.balance,
  };
}
