import { connection } from "next/server";
import { getRecentWins } from "@/lib/feed";
import { formatChips } from "@/lib/format";

// Бегущая строка последних выигрышей.
export async function WinsTicker() {
  // Лента читает данные из памяти, без куки и заголовков. Без connection()
  // Next собрал бы её один раз при сборке и показывал бы вечно одно и то же.
  // connection() говорит: «эту часть считать на каждый запрос».
  await connection();
  const wins = await getRecentWins();
  if (wins.length === 0) return null;

  // Список дублируется: анимация сдвигает ленту ровно на половину,
  // и вторая копия встаёт на место первой — прокрутка без шва.
  const items = [...wins, ...wins];

  return (
    <section
      aria-label="Последние выигрыши"
      className="relative overflow-hidden rounded-full border border-line bg-surface py-3"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-surface to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-surface to-transparent" />

      <ul className="flex w-max animate-marquee gap-10 whitespace-nowrap pl-10 text-sm hover:[animation-play-state:paused] motion-reduce:animate-none">
        {items.map((win, index) => (
          <li
            key={index}
            aria-hidden={index >= wins.length}
            className="flex items-center gap-2"
          >
            <span aria-hidden className="text-gold">
              ★
            </span>
            <span className="font-medium">{win.userName}</span>
            <span className="text-muted">· {win.gameTitle} ·</span>
            <span className="font-semibold text-win">
              +{formatChips(win.payout)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
