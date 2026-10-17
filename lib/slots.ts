import type { SlotSymbol, SlotVariant } from "@/lib/slot-variants";

// Чистые правила слотов: без своей случайности, поэтому файл работает и на сервере
// (там считается настоящий итог), и в браузере (там только мигание барабанов).

// Редкие символы весят меньше — выпадают реже. Индекс веса соответствует
// индексу символа в variant.symbols (0 — самый частый, последний — джекпот).
export const SYMBOL_WEIGHTS = [4, 3, 2, 1];

// randomInt(max) должна вернуть целое число от 0 до max - 1.
// На сервере это crypto.randomInt, в браузере для мигания — Math.random.
export type RandomInt = (max: number) => number;

export function pickSymbol(symbols: SlotSymbol[], randomInt: RandomInt): SlotSymbol {
  const weights = SYMBOL_WEIGHTS.slice(0, symbols.length);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let roll = randomInt(totalWeight);

  for (let i = 0; i < symbols.length; i++) {
    if (roll < weights[i]) return symbols[i];
    roll -= weights[i];
  }
  return symbols[symbols.length - 1];
}

export function randomGrid(variant: SlotVariant, randomInt: RandomInt): SlotSymbol[][] {
  return Array.from({ length: variant.rows }, () =>
    Array.from({ length: variant.columns }, () =>
      pickSymbol(variant.symbols, randomInt),
    ),
  );
}

// Каждый ряд — линия выплат: выигрывает, если в ряду все символы одинаковые.
export function calcSlotsPayout(grid: SlotSymbol[][], bet: number): number {
  let total = 0;
  for (const row of grid) {
    const lineWins = row.every((s) => s.icon === row[0].icon);
    if (lineWins) total += bet * row[0].multiplier;
  }
  return total;
}
