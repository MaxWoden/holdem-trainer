import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { getGames, getGameBySlug } from "@/lib/games";
import { slotVariants, getSlotVariant } from "@/lib/slot-variants";
import { SlotTable } from "@/components/games/slots/SlotTable";

// Снизу вверх: эта функция возвращает сразу оба сегмента — и slug, и theme.
// Темы бывают только у слотов, поэтому остальные игры отфильтрованы.
export async function generateStaticParams() {
  const { games } = await getGames();
  return games
    .filter((game) => game.type === "slots")
    .flatMap((game) =>
      slotVariants.map((variant) => ({ slug: game.slug, theme: variant.id }))
    );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; theme: string }>;
}): Promise<Metadata> {
  const { slug, theme } = await params;
  const game = await getGameBySlug(slug);
  const variant = getSlotVariant(theme);
  if (!game || !variant) return {};

  return { title: `${variant.name} · ${game.title}` };
}

export default async function SlotThemePage({
  params,
}: {
  params: Promise<{ slug: string; theme: string }>;
}) {
  const { slug, theme } = await params;
  const game = await getGameBySlug(slug);

  // У игр без тем (монетка, кости) этот маршрут не существует.
  if (!game || game.type !== "slots") notFound();

  const variant = getSlotVariant(theme);

  if (!variant) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/games/${slug}`}
          className="text-sm text-muted hover:text-ink"
        >
          ← Выбор темы
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">
          {variant.icon} {variant.name}
        </h1>
      </div>

      {/* Баланс игрока зависит от куки, поэтому автомат — за границей Suspense. */}
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-card border border-line bg-surface" />
        }
      >
        <SlotTable variant={variant} />
      </Suspense>
    </div>
  );
}
