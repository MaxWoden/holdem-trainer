import Link from "next/link";
import type { Game } from "@/lib/games";

// «Обложка» каждой игры — свой градиент. Строки полные, чтобы Tailwind их нашёл.
const COVERS: Record<Game["type"], string> = {
  slots: "from-fuchsia-700/60 via-purple-950/50 to-surface",
  "coin-flip": "from-amber-500/50 via-yellow-950/40 to-surface",
  dice: "from-sky-600/50 via-blue-950/50 to-surface",
  roulette: "from-red-700/60 via-emerald-950/50 to-surface",
};

export function GameCard({ game }: { game: Game }) {
  return (
    <Link
      href={`/games/${game.slug}`}
      className="group flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-glow"
    >
      <div
        className={`flex h-36 items-center justify-center bg-gradient-to-br ${COVERS[game.type]}`}
      >
        <span className="text-6xl drop-shadow-lg transition-transform duration-300 group-hover:scale-110">
          {game.icon}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold transition-colors group-hover:text-gold">
          {game.title}
        </h3>
        <p className="mt-2 flex-1 text-sm text-muted">{game.description}</p>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-gold">
            {game.minBet}–{game.maxBet} фишек
          </span>
          <span className="font-semibold transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            Играть →
          </span>
        </div>
      </div>
    </Link>
  );
}
