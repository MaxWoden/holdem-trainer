export const GAME_LIMITS = {
  "coin-flip": { minBet: 5, maxBet: 500 },
  dice: { minBet: 10, maxBet: 300 },
  roulette: { minBet: 5, maxBet: 1000 },
} as const;

export const COIN_MULTIPLIER = 2;
export type CoinSide = "heads" | "tails";
