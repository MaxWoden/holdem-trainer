import { z } from "zod";

const probability = z.number().min(0).max(1);
const handSchema = z.object({ label: z.string(), cards: z.array(z.string()).length(5), comparisonRanks: z.array(z.number().int()) });
export const resultSchema = z.object({
  hands: z.object({ player1: handSchema, player2: handSchema }),
  total: z.number().int().positive(),
  probabilities: z.object({ player1Win: probability, player2Win: probability, tie: probability }),
});

export function dealPayload(cards: string[]) {
  return { player1: cards.slice(0, 2), player2: cards.slice(2, 4), flop: cards.slice(4, 7), turn: cards[7], river: cards[8] };
}

export type OddsResult = z.infer<typeof resultSchema>;
