import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { getGames, getGameBySlug } from "@/lib/games";
import { slotVariants } from "@/lib/slot-variants";
import { CoinFlipGame } from "@/components/games/coin-flip/CoinFlipGame";
import { DiceGame } from "@/components/games/dice/DiceGame";
import { RouletteTable } from "@/components/games/roulette/RouletteTable";
import { buttonClass } from "@/components/ui/button";

// Какие игры собрать заранее. Ключ объекта совпадает с названием папки [slug].
export async function generateStaticParams() {
  const { games } = await getGames();
  return games.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) return {};

  return { title: game.title, description: game.description };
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/games" className="text-sm text-muted hover:text-ink">
            ← Все игры
          </Link>
          <h1 className="mt-2 flex items-center gap-3 font-display text-3xl font-bold md:text-4xl">
            <span aria-hidden>{game.icon}</span>
            {game.title}
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            {game.type === "slots" ? "Выбери тему барабанов." : game.description}
          </p>
        </div>
        <Link
          href={`/games/${slug}/rules`}
          className={buttonClass({ variant: "outline", size: "sm" })}
        >
          Правила игры
        </Link>
      </div>

      {/* Диспетчер по типу игры: слоты — выбор темы, остальные — свой игровой стол */}
      {game.type === "slots" && (
        <div className="grid gap-4 md:grid-cols-3">
          {slotVariants.map((variant) => (
            <Link
              key={variant.id}
              href={`/games/${slug}/${variant.id}`}
              className="group rounded-card border border-line bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-glow"
            >
              <span className="inline-block text-5xl transition-transform duration-300 group-hover:scale-110">
                {variant.icon}
              </span>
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
        <DiceGame slug={game.slug} minBet={game.minBet} maxBet={game.maxBet} />
      )}

      {game.type === "roulette" && (
        // Баланс игрока зависит от куки, поэтому стол — за границей Suspense.
        <Suspense
          fallback={
            <div className="h-[520px] animate-pulse rounded-card border border-line bg-surface" />
          }
        >
          <RouletteTable slug={game.slug} minBet={game.minBet} maxBet={game.maxBet} />
        </Suspense>
      )}
    </div>
  );
}
