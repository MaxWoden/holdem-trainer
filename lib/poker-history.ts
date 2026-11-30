import "server-only";
import { notFound, redirect } from "next/navigation";
import { authenticatedNestFetch } from "./nest-api";

import type { DuelOutcome } from "./duel-outcome";

export type SavedDeal = {
  duelOutcome: DuelOutcome | null; id: string; createdAt: string; player1: string[]; player2: string[]; flop: string[];
  player1Wins: number; player2Wins: number; ties: number;
};
export type DealDetail = SavedDeal & { duelId: string | null; runout?: string[]; hands: { player1: { label: string } | null; player2: { label: string } | null } };

export async function getSavedDeal(id: string): Promise<DealDetail> {
  const response = await authenticatedNestFetch(`/poker/history/${encodeURIComponent(id)}`);
  if (!response || response.status === 401) redirect("/login");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Не удалось загрузить раздачу");
  return response.json();
}
