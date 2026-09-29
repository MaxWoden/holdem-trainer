import Link from "next/link";
import { getGames } from "@/lib/games";
import { refreshGamesNow, refreshGamesPath, refreshGamesSoft } from "../actions";

// getGames() кэшируется: use cache + тег 'games' + профиль 'games'.
// При тёплом кэше страница отдаётся сразу, кнопки ниже — эксперименты
// с инвалидацией тега (updateTag против revalidateTag).

export default async function GamesPage() {
  const { games, fetchedAt } = await getGames();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Игры</h1>
        <p className="mt-2 text-muted">Выбирай игру и ставь фишки.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form action={refreshGamesNow}>
          <button className="rounded-full border border-line px-4 py-2 text-sm hover:border-gold">
            Обновить сразу
          </button>
        </form>
        <form action={refreshGamesSoft}>
          <button className="rounded-full border border-line px-4 py-2 text-sm hover:border-gold">
            Обновить мягко
          </button>
        </form>
        <form action={refreshGamesPath}>
          <button className="rounded-full border border-line px-4 py-2 text-sm hover:border-gold">
            Обновить всё
          </button>
        </form>
        <p className="text-xs text-muted">Кэш обновлён: {fetchedAt}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <Link
            key={game.slug}
            href={`/games/${game.slug}`}
            className="group rounded-card border border-line bg-surface p-6 transition-colors hover:border-gold/50"
          >
            <span className="text-4xl">{game.icon}</span>
            <h2 className="mt-4 font-display text-xl font-semibold group-hover:text-gold">
              {game.title}
            </h2>
            <p className="mt-2 text-sm text-muted">{game.description}</p>
            <p className="mt-4 text-sm text-gold">
              Ставка: {game.minBet}–{game.maxBet} фишек
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
