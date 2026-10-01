import { notFound } from "next/navigation";
import Link from "next/link";
import { getGames, getGameBySlug } from "@/lib/games";
import { slotVariants, getSlotVariant } from "@/lib/slot-variants";
import { SlotMachine } from "@/components/games/slots/SlotMachine";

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

      <SlotMachine variant={variant} />
    </div>
  );
}
