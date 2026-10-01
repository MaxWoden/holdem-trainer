import { cacheLife, cacheTag } from "next/cache";

export type GameType = "slots" | "coin-flip" | "dice";

export type Game = {
  slug: string;
  title: string;
  description: string;
  type: GameType;
  icon: string;
  minBet: number;
  maxBet: number;
  rules: string[];
};

const games: Game[] = [
  {
    slug: "lucky-sevens",
    title: "Lucky Sevens",
    description:
      "Классический слот. Выбирай тему барабанов и собирай линии символов.",
    type: "slots",
    icon: "🎰",
    minBet: 5,
    maxBet: 500,
    rules: [
      "Выбери тему барабанов: у каждой темы своя сетка и свой диапазон ставок.",
      "Выбери ставку фишками и нажми «Крутить».",
      "Каждый ряд символов — отдельная линия выплат. Линия выигрывает, если во всём ряду одинаковые символы.",
      "Выигрыш = ставка × множитель символа. Чем реже символ, тем выше множитель.",
      "Фишки виртуальные, реальных денег в игре нет.",
    ],
  },
  {
    slug: "coin-flip",
    title: "Орёл и решка",
    description: "Простая игра на удачу: угадай сторону монеты и удвой ставку.",
    type: "coin-flip",
    icon: "🪙",
    minBet: 5,
    maxBet: 500,
    rules: [
      "Выбери сторону монеты: орёл или решка.",
      "Сделай ставку от 5 до 500 фишек.",
      "Угадал — получаешь удвоенную ставку, не угадал — ставка сгорает.",
      "Игра в разработке, скоро появится.",
    ],
  },
  {
    slug: "dice-roll",
    title: "Кости",
    description: "Бросок двух костей. Угадай сумму или сыграй на чёт/нечет.",
    type: "dice",
    icon: "🎲",
    minBet: 10,
    maxBet: 300,
    rules: [
      "Бросаются две кости.",
      "Можно поставить на точную сумму или на чёт/нечет.",
      "Сделай ставку от 10 до 300 фишек.",
      "Коэффициенты выплат появятся вместе с игрой, она в разработке.",
    ],
  },
];

export type GamesSnapshot = {
  games: Game[];
  // Время наполнения кэша — временный индикатор для экспериментов с инвалидацией.
  fetchedAt: string;
};

// Асинхронная специально: сейчас просто отдаёт массив из памяти,
// но в Block 2 внутри появится fetch к NestJS — страницы,
// которые её вызывают, менять не придётся.
// Список и время лежат в одной записи кэша, поэтому разойтись не могут.
export async function getGames(): Promise<GamesSnapshot> {
  'use cache'
  cacheTag('games')
  cacheLife('games') // свой профиль из next.config.ts
  console.log("getGames вызван");
  await new Promise((r) => setTimeout(r, 2000));
  return { games, fetchedAt: new Date().toLocaleTimeString('ru-RU') };
}

export async function getGameBySlug(slug: string): Promise<Game | undefined> {
  return games.find((g) => g.slug === slug);
}
