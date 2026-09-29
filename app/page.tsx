import Link from "next/link";
import { getGames } from "@/lib/games";

const features = [
  {
    title: "Стартовый баланс",
    text: "Каждый игрок получает 1 000 фишек. Реальных денег здесь нет и не будет.",
  },
  {
    title: "Простые игры",
    text: "Монетка, кости, слоты. Правила каждой игры на отдельной странице.",
  },
  {
    title: "Рейтинг игроков",
    text: "Таблица лидеров обновляется на каждый запрос. Попади в топ.",
  },
];

// ВРЕМЕННО: эксперимент с инвалидацией кэша. Та же getGames() с тегом 'games',
// что и на /games. Смотрим, какие кнопки на /games меняют это время.
// После эксперимента удалить этот компонент и его вызов ниже.
async function GamesCacheProbe() {
  const { fetchedAt } = await getGames();
  return (
    <p className="text-center text-xs text-muted">
      Кэш списка игр обновлён: {fetchedAt}
    </p>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-16">
      <section className="rounded-card border border-line bg-gradient-to-br from-surface-2 to-surface px-8 py-16 text-center">
        <p className="mb-4 text-sm uppercase tracking-widest text-muted">
          Казино на виртуальной валюте
        </p>
        <h1 className="font-display text-4xl font-bold leading-tight md:text-6xl">
          Ставь фишки, <span className="text-gold">не деньги</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-muted">
          Играй в классические игры, копи фишки и соревнуйся с другими игроками
          в рейтинге.
        </p>
        <Link
          href="/games"
          className="mt-10 inline-block rounded-full bg-gold px-8 py-3 font-semibold text-bg transition-colors hover:bg-gold-strong"
        >
          К играм
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-card border border-line bg-surface p-6"
          >
            <h2 className="font-display text-lg font-semibold">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm text-muted">{feature.text}</p>
          </div>
        ))}
      </section>

      <GamesCacheProbe />
    </div>
  );
}
