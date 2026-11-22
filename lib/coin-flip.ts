import type { CoinSide } from "@/backend/src/games/rules/limits";
export { COIN_MULTIPLIER, type CoinSide } from "@/backend/src/games/rules/limits";

export const SIDE_LABELS: Record<CoinSide, string> = {
  heads: "Орёл",
  tails: "Решка",
};
