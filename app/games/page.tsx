import { WinsTicker } from "@/components/home/WinsTicker";
import type { Metadata } from "next";
import { getGames } from "@/lib/games";
import { GameCard } from "@/components/games/GameCard";

export const metadata: Metadata = {
  title: "Игры",
  description: "Выбирай игру и ставь фишки.",
};

export default async function GamesPage() {
  // Закэширован через use cache: страница отдаётся сразу.
  const { games } = await getGames();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold md:text-4xl">Игры</h1>
        <p className="mt-2 text-muted">
          Выбирай стол и ставь фишки. Результат каждой ставки считает сервер.
        </p>
      </div>

      <WinsTicker />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {games.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
    </div>
  );
}
