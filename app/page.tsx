import ManagerSection from "@/components/layout/ManagerSection";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import casino from "@/public/casino.jpg";
import { getGames } from "@/lib/games";
import { Greeting } from "@/components/greeting/Greeting";
import { GameCard } from "@/components/games/GameCard";
import { WinsTicker } from "@/components/home/WinsTicker";
import { buttonClass } from "@/components/ui/button";

const features = [
  {
    icon: "🪙",
    title: "Стартовый баланс",
    text: "Каждый игрок получает 1 000 фишек. Реальных денег здесь нет и не будет.",
  },
  {
    icon: "🛡️",
    title: "Честная игра",
    text: "Результат каждой ставки считает сервер, его нельзя подделать из браузера.",
  },
  {
    icon: "🏆",
    title: "Рейтинг игроков",
    text: "Таблица лидеров обновляется после каждой ставки. Попади в топ.",
  },
];

export default function HomePage() {
  return <ManagerSection><ManagerHome /></ManagerSection>;
}

async function ManagerHome() {
  // Список игр закэширован (use cache), поэтому эта часть — в статической оболочке.
  const { games } = await getGames();

  return (
    <div className="space-y-14">
      {/* Баннер: картинка на весь блок и затемнение слева, чтобы читался текст */}
      <section className="relative isolate overflow-hidden rounded-card border border-line">
        <Image
          src={casino}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/85 to-bg/20" />

        <div className="max-w-xl animate-fade-up px-6 py-16 md:px-12 md:py-24">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            Казино на виртуальной валюте
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight md:text-6xl">
            Ставь фишки, <span className="text-gold">не деньги</span>
          </h1>
          <p className="mt-6 text-lg text-muted">
            Рулетка, слоты, кости и монетка. Копи фишки и соревнуйся с другими
            игроками в рейтинге.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/games" className={buttonClass({ size: "lg" })}>
              К играм
            </Link>
            <Link
              href="/leaderboard"
              className={buttonClass({ variant: "outline", size: "lg" })}
            >
              Рейтинг
            </Link>
          </div>

          {/* Приветствие зависит от куки — за границей Suspense */}
          <div className="mt-8 min-h-10">
            <Suspense fallback={null}>
              <Greeting />
            </Suspense>
          </div>
        </div>
      </section>

      <WinsTicker />

      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold">Популярные игры</h2>
          <Link href="/games" className="text-sm text-gold hover:underline">
            Все игры →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-card border border-line bg-surface p-6"
          >
            <span className="text-3xl">{feature.icon}</span>
            <h3 className="mt-3 font-display text-lg font-semibold">
              {feature.title}
            </h3>
            <p className="mt-2 text-sm text-muted">{feature.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
