import { getLeaderboard } from "@/lib/leaderboard";

export default async function LeaderboardTable() {
  const users = await getLeaderboard();

  // Не полагаемся на порядок в массиве: рейтинг всегда по убыванию баланса.
  const ranked = [...users].sort((a, b) => b.totalAmount - a.totalAmount);

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <table className="w-full text-left">
        <thead className="bg-surface-2 text-xs uppercase tracking-widest text-muted">
          <tr>
            <th className="w-16 px-6 py-3 font-medium">Место</th>
            <th className="px-6 py-3 font-medium">Игрок</th>
            <th className="px-6 py-3 text-right font-medium">Баланс</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((user, index) => (
            <tr
              key={user.id}
              className="border-t border-line transition-colors hover:bg-surface-2"
            >
              <td
                className={`px-6 py-4 font-display text-lg font-bold ${
                  index === 0 ? "text-gold" : "text-muted"
                }`}
              >
                {index + 1}
              </td>
              <td className="px-6 py-4 font-medium">{user.name}</td>
              <td className="px-6 py-4 text-right font-semibold text-gold">
                {user.totalAmount.toLocaleString("ru-RU")}
                <span className="ml-1 text-xs font-normal text-muted">
                  фишек
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
