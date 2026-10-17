import "server-only";

// Лента последних выигрышей. Пока в памяти сервера, как и кошелёк;
// с бэкендом это станет запросом к таблице истории ставок.

export type WinEntry = {
  userName: string;
  gameTitle: string;
  payout: number;
};

const MAX_ENTRIES = 20;

// Несколько выигрышей мок-игроков, чтобы лента не была пустой при старте.
const SEED: WinEntry[] = [
  { userName: "Игорь", gameTitle: "Европейская рулетка", payout: 1800 },
  { userName: "Анна", gameTitle: "Слоты «Зевс»", payout: 750 },
  { userName: "Дмитрий", gameTitle: "Кости", payout: 300 },
  { userName: "Ольга", gameTitle: "Орёл и решка", payout: 200 },
  { userName: "Игорь", gameTitle: "Слоты «Фрукты»", payout: 500 },
  { userName: "Анна", gameTitle: "Европейская рулетка", payout: 360 },
];

// globalThis — по той же причине, что и в кошельке: переживает перезагрузку модулей в dev.
const store = globalThis as typeof globalThis & { __fishkaWins?: WinEntry[] };
const wins = (store.__fishkaWins ??= [...SEED]);

export async function recordWin(entry: WinEntry): Promise<void> {
  wins.unshift(entry);
  if (wins.length > MAX_ENTRIES) wins.length = MAX_ENTRIES;
}

export async function getRecentWins(): Promise<WinEntry[]> {
  return [...wins];
}
