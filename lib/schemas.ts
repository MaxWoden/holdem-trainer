import { z } from "zod";

// Общие схемы для игровых экшенов. Лежат не в файле с "use server":
// оттуда можно экспортировать только async-функции.

export const slugSchema = z.string().min(1);

// Лимиты у каждой игры (и у каждой темы слотов) свои, поэтому схему ставки
// собираем под конкретные minBet/maxBet. Подходит любой объект с этими полями.
export function amountSchemaFor(limits: { minBet: number; maxBet: number }) {
  return z.coerce
    .number({ error: "Введи число" })
    .int("Ставка должна быть целым числом")
    .min(limits.minBet, `Минимальная ставка ${limits.minBet}`)
    .max(limits.maxBet, `Максимальная ставка ${limits.maxBet}`);
}
