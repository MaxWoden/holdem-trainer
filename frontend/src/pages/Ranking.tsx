import { Link, useSearchParams } from "react-router-dom";
import { Load } from "../Load";
import { formatChips } from "@/lib/format";
import type { User } from "../session";
const MEDALS = ["🥇","🥈","🥉"];
type Ranking = { entries: {id:string; name:string; balanceCents:number}[]; page:number; offset:number; pages:number };
export function RankingPage({me}:{me:User}) {
  const page = useSearchParams()[0].get("page") || "1";
  const path = "/leaderboard/pages?page=" + (/^[1-9]\d*$/.test(page) ? page : "1");
  return <section><h1 className="mb-5 text-3xl font-bold">Рейтинг игроков</h1><Load<Ranking> key={path} path={path}>{ranking => <Table ranking={ranking} me={me}/>}</Load></section>;
}
function Table({ranking, me}:{ranking:Ranking; me:User}) {
  const { entries, offset, pages } = ranking;
  if (entries.length === 0) return <p className="text-muted">В рейтинге пока нет игроков.</p>;

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <table className="w-full text-left">
        <thead className="bg-surface-2 text-xs uppercase tracking-widest text-muted">
          <tr>
            <th className="w-16 px-3 sm:px-6 py-3 font-medium">Место</th>
            <th className="px-3 sm:px-6 py-3 font-medium">Игрок</th>
            <th className="px-3 sm:px-6 py-3 text-right font-medium">Баланс</th>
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
                  className={`px-3 sm:px-6 py-4 font-display text-lg font-bold ${
                    offset + index === 0 ? "text-gold" : "text-muted"
                  }`}
                >
                  {MEDALS[offset + index] ?? offset + index + 1}
                </td>
                <td className="px-3 sm:px-6 py-4 font-medium break-all">
                  {entry.name}
                  {isMe && (
                    <span className="ml-2 rounded-full border border-gold/40 px-2 py-0.5 text-xs text-gold">
                      это ты
                    </span>
                  )}
                </td>
                <td className="px-3 sm:px-6 py-4 text-right font-semibold text-gold">
                  {formatChips(entry.balanceCents)}
                  <span className="ml-1 text-xs font-normal text-muted">
                    фишек
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {pages > 1 && <nav aria-label="Страницы рейтинга" className="flex items-center justify-between gap-2 border-t border-line p-4 text-sm">
        <span>{ranking.page > 1 && <Link className="text-gold underline" to={`?page=${ranking.page - 1}`}>Назад</Link>}</span>
        <span>Страница {ranking.page} из {pages}</span>
        <span>{ranking.page < pages && <Link className="text-gold underline" to={`?page=${ranking.page + 1}`}>Далее</Link>}</span>
      </nav>}
    </div>
  );
}
