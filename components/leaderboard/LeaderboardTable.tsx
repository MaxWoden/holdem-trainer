import { getLeaderboard } from "@/lib/leaderboard";
import { getCurrentUser } from "@/lib/auth";
import { formatChips } from "@/lib/format";

const MEDALS = ["🥇", "🥈", "🥉"];

// Балансы меняются после каждой ставки, поэтому таблица считается на каждый
// запрос. Чтение куки (getCurrentUser) само делает компонент динамическим:
// без него Next собрал бы таблицу один раз при сборке со стартовыми балансами.
export default async function LeaderboardTable() {
  const [entries, me] = await Promise.all([getLeaderboard(), getCurrentUser()]);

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
          {entries.map((entry, index) => {
            const isMe = entry.id === me?.id;

            return (
              <tr
                key={entry.id}
                className={`border-t border-line transition-colors hover:bg-surface-2 ${
                  isMe ? "bg-gold/5" : ""
                }`}
              >
                <td
                  className={`px-6 py-4 font-display text-lg font-bold ${
                    index === 0 ? "text-gold" : "text-muted"
                  }`}
                >
                  {MEDALS[index] ?? index + 1}
                </td>
                <td className="px-6 py-4 font-medium">
                  {entry.name}
                  {isMe && (
                    <span className="ml-2 rounded-full border border-gold/40 px-2 py-0.5 text-xs text-gold">
                      это ты
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right font-semibold text-gold">
                  {formatChips(entry.balance)}
                  <span className="ml-1 text-xs font-normal text-muted">
                    фишек
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
