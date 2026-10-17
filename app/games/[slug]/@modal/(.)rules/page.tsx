import { notFound } from "next/navigation";
import { getGames, getGameBySlug } from "@/lib/games";
import { Modal } from "@/components/ui/Modal";
import { RulesList } from "@/components/games/RulesList";

// (.)rules — перехват роута rules того же уровня. Срабатывает только при
// переходе по ссылке внутри приложения; при F5 или прямой ссылке
// откроется обычная страница rules/page.tsx.

export async function generateStaticParams() {
  const { games } = await getGames();
  return games.map((game) => ({ slug: game.slug }));
}

export default async function RulesModal({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);

  if (!game) notFound();

  return (
    <Modal title={`Правила: ${game.title}`}>
      <RulesList rules={game.rules} className="pl-5" />
    </Modal>
  );
}
