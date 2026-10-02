"use server";

import { getGameBySlug } from "@/lib/games";
import { z } from "zod";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";

// Сразу: следующий запрос ждёт свежие данные (read-your-own-writes).
// Только Server Actions.
export async function refreshGamesNow() {
  updateTag("games");
}

// Мягко: отдаём старое, обновляем в фоне (stale-while-revalidate).
// Работает и в Route Handlers, поэтому подходит для вебхуков.
export async function refreshGamesSoft() {
  revalidateTag("games", "max");
}

// По адресу: инвалидирует страницу /games, а не данные по тегу.
export async function refreshGamesPath() {
  revalidatePath("/games");
}

export type BetResult = {
  ok: boolean;
  message: string;
  amount: number;
};

const slugSchema = z.string().min(1);

export async function placeBet(
  prevState: BetResult,
  formData: FormData,
): Promise<BetResult> {
  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) {
    return { ok: false, message: "Некорректный запрос", amount: 0 };
  }

  const game = await getGameBySlug(slug.data);
  if (!game) {
    return { ok: false, message: "Игра не найдена", amount: 0 };
  }

  // Лимиты берутся из игры, поэтому схему для ставки собираем после её поиска.
  const amountSchema = z.coerce
    .number({ error: "Введи число" })
    .int("Ставка должна быть целым числом")
    .min(game.minBet, `Минимальная ставка ${game.minBet}`)
    .max(game.maxBet, `Максимальная ставка ${game.maxBet}`);

  const amount = amountSchema.safeParse(formData.get("amount"));
  if (!amount.success) {
    return { ok: false, message: amount.error.issues[0].message, amount: 0 };
  }

  return {
    ok: true,
    message: `Ставка ${amount.data} принята`,
    amount: amount.data,
  };
}
