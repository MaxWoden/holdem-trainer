// Чистые правила монетки: без случайности, можно импортировать в клиент.
// Сам бросок делается только на сервере, в Server Action flipCoin.

export type CoinSide = "heads" | "tails";

export const COIN_MULTIPLIER = 2;

export const SIDE_LABELS: Record<CoinSide, string> = {
  heads: "Орёл",
  tails: "Решка",
};
