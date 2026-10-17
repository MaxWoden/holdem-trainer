// Чистые правила европейской рулетки: без случайности и без серверных модулей.
// Работают и на сервере (расчёт выигрыша), и в браузере (поле, колесо, подсказки).
// Сам спин делается только на сервере, в Server Action spinRoulette.

// Порядок чисел на настоящем европейском колесе, по часовой стрелке от зеро.
// Красные и чёрные чередуются, зеро одно.
export const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

// Угол одной ячейки колеса: 360° / 37.
export const SEGMENT_DEG = 360 / WHEEL_ORDER.length;

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type PocketColor = "red" | "black" | "green";

export function colorOf(n: number): PocketColor {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

export function colorLabel(n: number): string {
  const color = colorOf(n);
  if (color === "green") return "зеро";
  return color === "red" ? "красное" : "чёрное";
}

// --- Ставки ---

// «Внешние» ставки на равные шансы: выигрыш ×2.
export type OutsideBetType = "red" | "black" | "even" | "odd" | "low" | "high";

// Место на поле, куда кладут фишку (без суммы).
export type BetSpot =
  | { type: "number"; value: number } // одно число 0–36
  | { type: OutsideBetType }
  | { type: "dozen" | "column"; value: number }; // 1, 2 или 3

// Ставка = место на поле + сколько фишек на нём.
export type RouletteBet = BetSpot & { amount: number };

// Во сколько раз возвращается ставка при выигрыше (вместе с самой ставкой).
export function multiplierFor(spot: BetSpot): number {
  if (spot.type === "number") return 36;
  if (spot.type === "dozen" || spot.type === "column") return 3;
  return 2;
}

export function isWinning(spot: BetSpot, n: number): boolean {
  if (spot.type === "number") return n === spot.value;
  // Зеро проигрывает все остальные ставки.
  if (n === 0) return false;

  if (spot.type === "red") return colorOf(n) === "red";
  if (spot.type === "black") return colorOf(n) === "black";
  if (spot.type === "even") return n % 2 === 0;
  if (spot.type === "odd") return n % 2 === 1;
  if (spot.type === "low") return n <= 18;
  if (spot.type === "high") return n >= 19;
  // Дюжины: 1–12, 13–24, 25–36.
  if (spot.type === "dozen") return Math.ceil(n / 12) === spot.value;
  // Колонки: 1-я — 1, 4, 7…; 2-я — 2, 5, 8…; 3-я — 3, 6, 9…
  if (spot.type === "column") return ((n - 1) % 3) + 1 === spot.value;
  return false;
}

// Сколько фишек получает игрок за спин (0 — всё проиграно).
export function calcRoulettePayout(bets: RouletteBet[], n: number): number {
  return bets.reduce(
    (sum, bet) => (isWinning(bet, n) ? sum + bet.amount * multiplierFor(bet) : sum),
    0,
  );
}

// Уникальный ключ места на поле: фишки на одном месте складываются.
export function betKey(spot: BetSpot): string {
  return "value" in spot ? `${spot.type}:${spot.value}` : spot.type;
}

// --- Колесо ---

// Угол, на который нужно повернуть колесо, чтобы число n встало под стрелку
// сверху. extraTurns — сколько полных оборотов сделать для красоты.
// Пример: ячейка с индексом 10 стоит на 10 × 9.73° = 97.3° от верха.
// Чтобы привести её наверх, колесо должно оказаться повёрнутым на 360 − 97.3 = 262.7°.
export function rotationToShow(
  current: number,
  n: number,
  extraTurns: number,
): number {
  const index = WHEEL_ORDER.indexOf(n);
  const target = (360 - index * SEGMENT_DEG) % 360;
  const currentMod = ((current % 360) + 360) % 360;
  const delta = (target - currentMod + 360) % 360;
  return current + extraTurns * 360 + delta;
}
