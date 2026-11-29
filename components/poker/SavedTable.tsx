import { duelResults } from "@/lib/duel-outcome";
import Image from "next/image";
import type { DealDetail, SavedDeal } from "@/lib/poker-history";

const suits: Record<string, string> = { s: "♠", h: "♥", d: "♦", c: "♣" };
const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 2 });

export function SavedTable({ deal, hands }: { deal: SavedDeal; hands?: DealDetail["hands"] }) {
  const stage = ["Флоп", "Тёрн", "Ривер"][deal.flop.length - 3];
  const total = deal.player1Wins + deal.player2Wins + deal.ties;
  const river = deal.flop.length === 5;
  const groups = [
    { title: "Игрок 1", cards: deal.player1, label: hands?.player1?.label },
    { title: "Игрок 2", cards: deal.player2, label: hands?.player2?.label },
    { title: "Общие карты", cards: deal.flop },
  ];
  return <article className="space-y-4 rounded-card border border-line bg-surface p-4 sm:p-6">
    <header className="flex items-center justify-between gap-3">
      <span className="font-display text-gold">{stage}</span>
      <time className="text-sm text-muted" dateTime={deal.createdAt}>{new Date(deal.createdAt).toLocaleString("ru-RU", { timeZone: "Europe/Moscow", dateStyle: "short", timeStyle: "short" })} МСК</time>
    </header>
    <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#153e33] p-3 sm:p-5">
      {groups.map(group => <div key={group.title} className="min-w-0 space-y-2 last:col-span-2">
        <p className="text-sm font-medium text-white">{group.title}</p>
        <div className="flex gap-1.5">{!group.cards.length && <span className="text-sm text-muted">Карты закрыты</span>}{group.cards.map(card => <Image key={card}
          src={`/cards/${card.toUpperCase().replace("T", "0")}.png`} width={226} height={314} unoptimized
          className={hands ? "h-auto w-[min(14vw,78px)] rounded shadow" : "h-auto w-9 rounded shadow sm:w-11"}
          alt={(card[0] === "T" ? "10" : card[0]) + suits[card[1]]} />)}</div>
        {group.label && <p className="text-sm text-white">{group.label}</p>}
      </div>)}
    </div>
    {deal.duelOutcome && <p>Итог дуэли · {duelResults[deal.duelOutcome]}</p>}
    {river && <p className="font-semibold">{deal.ties ? "Ничья" : deal.player1Wins ? "Победил игрок 1" : "Победил игрок 2"}</p>}
    {total > 0 && (!river || hands) && <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {([["Победа игрока 1", deal.player1Wins], ["Победа игрока 2", deal.player2Wins], ["Ничья", deal.ties]] as const).map(([label, count]) =>
        <div key={label}><dt className="text-muted">{label}</dt><dd className="font-semibold">{percent.format(count / total)}</dd></div>)}
    </dl>}
  </article>;
}
