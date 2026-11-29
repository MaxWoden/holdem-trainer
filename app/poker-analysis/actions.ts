"use server";

import { nestFetch, authenticatedNestFetch } from "@/lib/nest-api";
import { z } from "zod";

const probability = z.number().min(0).max(1);
const resultSchema = z.object({
  total: z.number().int().positive(),
  probabilities: z.object({ player1Win: probability, player2Win: probability, tie: probability }),
});

export async function calculateOdds(cards: string[]) {
  const response = await nestFetch("/poker/odds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player1: cards.slice(0, 2), player2: cards.slice(2, 4), flop: cards.slice(4) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Ошибка расчёта");
  return resultSchema.parse(await response.json());
}

export async function saveAnalysis(cards: string[]) {
  const response = await authenticatedNestFetch("/poker/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player1: cards.slice(0, 2), player2: cards.slice(2, 4), flop: cards.slice(4) }),
  });
  if (!response?.ok) throw new Error("Не удалось сохранить раздачу");
}
