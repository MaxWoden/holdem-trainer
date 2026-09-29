import LeaderboardTable from "@/components/leaderboard/LeaderboardTable";

export default function LeaderboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Лидеры</h1>
        <p className="mt-2 text-muted">Рейтинг игроков по балансу фишек.</p>
      </div>

      <LeaderboardTable />
    </div>
  );
}
