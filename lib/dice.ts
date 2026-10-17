// Чистые правила игры в кости: без случайности и без серверных модулей,
// поэтому файл можно импортировать и в клиентский компонент (для подсказок).
// Сам бросок делается только на сервере, в Server Action rollDice.

export type DiceBet = "even" | "odd" | "sum";

export const PARITY_MULTIPLIER = 2;

// Из 36 комбинаций двух костей сумма 7 выпадает 6 раз, а 2 и 12 — по одному.
// Чем реже сумма, тем выше множитель.
export const SUM_MULTIPLIERS: Record<number, number> = {
  2: 30,
  3: 15,
  4: 10,
  5: 8,
  6: 6,
  7: 5,
  8: 6,
  9: 8,
  10: 10,
  11: 15,
  12: 30,
};

export const DIE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

// Сколько фишек получает игрок (0 — проигрыш).
export function getPayout(
  bet: DiceBet,
  target: number | null,
  dice: [number, number],
  amount: number,
): number {
  const sum = dice[0] + dice[1];

  if (bet === "even") return sum % 2 === 0 ? amount * PARITY_MULTIPLIER : 0;
  if (bet === "odd") return sum % 2 === 1 ? amount * PARITY_MULTIPLIER : 0;
  return sum === target ? amount * SUM_MULTIPLIERS[sum] : 0;
}
