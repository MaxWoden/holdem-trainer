"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getBalance, settleBet } from "@/lib/wallet";
import { recordWin } from "@/lib/feed";
import { amountSchemaFor } from "@/lib/schemas";
import { getSlotVariant, type SlotSymbol } from "@/lib/slot-variants";
import { calcSlotsPayout, randomGrid } from "@/lib/slots";
import { formatChips } from "@/lib/format";
import type { GameResultBase } from "@/lib/game-types";

export type SlotsResult = GameResultBase & {
  grid: SlotSymbol[][] | null;
};

const variantIdSchema = z.string().min(1);

// Этот экшен вызывается не из формы, а прямо из обработчика клика:
// Server Action — обычная async-функция, её можно вызвать с аргументами.
// Аргументы проверяем так же строго, как поля формы: их тоже можно подделать.
export async function spinSlots(
  variantId: string,
  bet: number,
): Promise<SlotsResult> {
  const fail = (message: string): SlotsResult => ({
    ok: false,
    message,
    payout: 0,
    balance: null,
    grid: null,
  });

  const user = await getCurrentUser();
  if (!user) return fail("Войди, чтобы играть");

  const id = variantIdSchema.safeParse(variantId);
  if (!id.success) return fail("Некорректный запрос");

  const variant = getSlotVariant(id.data);
  if (!variant) return fail("Автомат не найден");

  // Лимиты ставок у каждой темы свои.
  const amount = amountSchemaFor(variant).safeParse(bet);
  if (!amount.success) return fail(amount.error.issues[0].message);

  if (amount.data > (await getBalance(user.id))) {
    return fail("Недостаточно фишек");
  }

  // Итог решает сервер, барабаны в браузере только показывают его.
  const grid = randomGrid(variant, (max) => randomInt(0, max));
  const payout = calcSlotsPayout(grid, amount.data);

  const settled = await settleBet(user.id, amount.data, payout);
  if (!settled.ok) return fail("Недостаточно фишек");

  // Выигрыш попадает в ленту на главной.
  if (payout > 0) {
    await recordWin({ userName: user.name, gameTitle: `Слоты «${variant.name}»`, payout });
  }

  // Перерисовать текущую страницу: шапка покажет новый баланс.
  refresh();

  return {
    ok: true,
    message:
      payout > 0
        ? `Выигрыш! +${formatChips(payout)} фишек`
        : "Не повезло. Попробуй ещё раз.",
    payout,
    balance: settled.balance,
    grid,
  };
}
