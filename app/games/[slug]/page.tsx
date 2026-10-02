import { notFound } from "next/navigation";
import Link from "next/link";
import { getGames, getGameBySlug } from "@/lib/games";
import { slotVariants } from "@/lib/slot-variants";
import { CoinFlipGame } from "@/components/games/coin-flip/CoinFlipGame";

// Какие игры собрать заранее. Ключ объекта совпадает с названием папки [slug].
export async function generateStaticParams() {
  const { games } = await getGames();
  return games.map((game) => ({ slug: game.slug }));
}

export default async function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);

  if (!game) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/games" className="text-sm text-muted hover:text-ink">
          ← Все игры
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">{game.title}</h1>
        <p className="mt-2 text-muted">
          {game.type === "slots" ? "Выбери тему барабанов." : game.description}
        </p>
        <Link
          href={`/games/${slug}/rules`}
          className="mt-3 inline-block text-sm text-gold hover:underline"
        >
          Правила игры
        </Link>
      </div>

      {/* Диспетчер по типу игры: слоты — выбор темы, монетка — форма ставки, кости — заглушка */}
      {game.type === "slots" && (
        <div className="grid gap-4 md:grid-cols-3">
          {slotVariants.map((variant) => (
            <Link
              key={variant.id}
              href={`/games/${slug}/${variant.id}`}
              className="group rounded-card border border-line bg-surface p-6 transition-colors hover:border-gold/50"
            >
              <span className="text-4xl">{variant.icon}</span>
              <h2 className="mt-4 font-display text-xl font-semibold group-hover:text-gold">
                {variant.name}
              </h2>
              <p className="mt-2 text-sm text-muted">
                Сетка {variant.columns}×{variant.rows}
              </p>
              <p className="mt-4 text-sm text-gold">
                Ставка: {variant.minBet}–{variant.maxBet} фишек
              </p>
            </Link>
          ))}
        </div>
      )}

      {game.type === "coin-flip" && (
       <CoinFlipGame slug={game.slug} minBet={game.minBet} maxBet={game.maxBet} />
      )}

      {game.type === "dice" && (
        <div className="rounded-card border border-line bg-surface p-6 text-muted">
          Эта игра пока в разработке.
        </div>
      )}
    </div>
  );
}
