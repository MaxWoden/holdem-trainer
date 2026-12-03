import type { DuelOutcome } from "./duel-outcome";

export type SavedDeal = {
  duelOutcome: DuelOutcome | null; id: string; createdAt: string; player1: string[]; player2: string[]; flop: string[];
  player1Wins: number; player2Wins: number; ties: number;
};
export type DealDetail = SavedDeal & { duelId: string | null; runout?: string[]; hands: { player1: { label: string } | null; player2: { label: string } | null } };
