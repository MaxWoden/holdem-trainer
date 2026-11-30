import { Suspense } from "react";
import type { Metadata } from "next";
import LeaderboardTable from "@/components/leaderboard/LeaderboardTable";

export const metadata: Metadata = {
  title: "Рейтинг",
  description: "Рейтинг игроков по балансу фишек.",
};

export default function LeaderboardPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Рейтинг игроков</h1>
        <p className="mt-2 text-muted">Рейтинг игроков по балансу фишек.</p>
      </div>

      <Suspense fallback={<p className="text-muted">Загружаем рейтинг…</p>}>
        <LeaderboardTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
