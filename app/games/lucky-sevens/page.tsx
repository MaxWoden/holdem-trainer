import { notFound } from "next/navigation";
import Link from "next/link";
import { getGameBySlug } from "@/lib/games";
import { slotVariants } from "@/lib/slot-variants";

export default async function LuckySevensPage() {
  const game = await getGameBySlug("lucky-sevens");

  if (!game) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/games" className="text-sm text-muted hover:text-ink">
          ← Все игры
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">{game.title}</h1>
        <p className="mt-2 text-muted">Выбери тему барабанов.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {slotVariants.map((variant) => (
          <Link
            key={variant.id}
            href={`/games/lucky-sevens/${variant.id}`}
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
    </div>
  );
}
