"use server";

import { nestFetch, authenticatedNestFetch } from "@/lib/nest-api";
import { z } from "zod";

const probability = z.number().min(0).max(1);
const handSchema = z.object({ label: z.string(), cards: z.array(z.string()).length(5), comparisonRanks: z.array(z.number().int()) });
const resultSchema = z.object({
  hands: z.object({ player1: handSchema, player2: handSchema }),
  total: z.number().int().positive(),
  probabilities: z.object({ player1Win: probability, player2Win: probability, tie: probability }),
});

export async function calculateOdds(cards: string[]) {
  const response = await nestFetch("/poker/odds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player1: cards.slice(0, 2), player2: cards.slice(2, 4), flop: cards.slice(4, 7), turn: cards[7], river: cards[8] }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Ошибка расчёта");
  return resultSchema.parse(await response.json());
}

export async function saveAnalysis(cards: string[], duelId?: string) {
  if (duelId) {
    const id = z.uuid().parse(duelId);
    const response = await authenticatedNestFetch(`/poker/duels/${id}/review`, {method: "POST"});
    if (!response?.ok) throw new Error("Не удалось сохранить разбор дуэли");
    return;
  }
  const response = await authenticatedNestFetch("/poker/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player1: cards.slice(0, 2), player2: cards.slice(2, 4), flop: cards.slice(4, 7), turn: cards[7], river: cards[8] }),
  });
  if (!response?.ok) throw new Error("Не удалось сохранить раздачу");
}
