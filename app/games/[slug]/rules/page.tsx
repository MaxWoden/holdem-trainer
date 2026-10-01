import { notFound } from "next/navigation";
import Link from "next/link";
import { getGames, getGameBySlug } from "@/lib/games";

// Без аргументов: Next вызывает её при сборке.
// Ключ `slug` совпадает с папкой [slug], а текст правил сюда не кладём:
// он берётся по slug из данных уже внутри страницы.
export async function generateStaticParams() {
  const { games } = await getGames();
  return games.map((game) => ({ slug: game.slug }));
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

      <ol className="list-decimal space-y-3 rounded-card border border-line bg-surface p-6 pl-10 text-muted">
        {game.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ol>
    </div>
  );
}
