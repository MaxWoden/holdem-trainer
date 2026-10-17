import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getGames, getGameBySlug } from "@/lib/games";
import { RulesList } from "@/components/games/RulesList";

// Без аргументов: Next вызывает её при сборке.
// Ключ `slug` совпадает с папкой [slug], а текст правил сюда не кладём:
// он берётся по slug из данных уже внутри страницы.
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

  return { title: `Правила: ${game.title}` };
}

export default async function RulesPage({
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
        <Link
          href={`/games/${slug}`}
          className="text-sm text-muted hover:text-ink"
        >
          ← К игре
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">
          Правила: {game.title}
        </h1>
      </div>

      <RulesList
        rules={game.rules}
        className="rounded-card border border-line bg-surface p-6 pl-10"
      />
    </div>
  );
}
