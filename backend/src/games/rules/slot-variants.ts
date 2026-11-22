import type { SlotVariantId } from "./game-round.js";

export type SlotSymbol = { icon: string; multiplier: number };

export type SlotVariant = {
  id: SlotVariantId;
  name: string;
  icon: string;
  columns: number; // число барабанов (реелов)
  rows: number; // число символов на барабане = число линий выплат
  minBet: number;
  maxBet: number;
  symbols: SlotSymbol[];
};

export const slotVariants: SlotVariant[] = [
  {
    id: "fruits",
    name: "Фрукты",
    icon: "🍉",
    columns: 3,
    rows: 3,
    minBet: 10,
    maxBet: 200,
    symbols: [
      { icon: "🍇", multiplier: 2 },
      { icon: "🍒", multiplier: 3 },
      { icon: "🍉", multiplier: 5 },
      { icon: "7️⃣", multiplier: 10 },
    ],
  },
  {
    id: "zeus",
    name: "Зевс",
    icon: "⚡",
    columns: 5,
    rows: 5,
    minBet: 25,
    maxBet: 500,
    symbols: [
      { icon: "🏛️", multiplier: 2 },
      { icon: "🦅", multiplier: 3 },
      { icon: "⚡", multiplier: 5 },
      { icon: "👑", multiplier: 15 },
    ],
  },
  {
    id: "dogs",
    name: "Собаки",
    icon: "🐕",
    columns: 3,
    rows: 5,
    minBet: 5,
    maxBet: 100,
    symbols: [
      { icon: "🦴", multiplier: 2 },
      { icon: "🐾", multiplier: 3 },
      { icon: "🐕", multiplier: 5 },
      { icon: "🏆", multiplier: 10 },
    ],
  },
];

export function getSlotVariant(id: string) {
  return slotVariants.find((v) => v.id === id);
}
