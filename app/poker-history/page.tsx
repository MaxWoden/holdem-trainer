import { Suspense } from "react";
import { redirect } from "next/navigation";
import { authenticatedNestFetch } from "@/lib/nest-api";

type Analysis = {
  id: string; createdAt: string; player1: string[]; player2: string[]; flop: string[];
  player1Wins: number; player2Wins: number; ties: number;
};

async function History() {
  const response = await authenticatedNestFetch("/poker/history");
  if (!response || response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Не удалось загрузить историю");
  const rows: Analysis[] = await response.json();
  return rows.length ? rows.map(row => {
    const total = row.player1Wins + row.player2Wins + row.ties;
    const percent = (wins: number) => (wins / total).toLocaleString("ru-RU", {style: "percent", maximumFractionDigits: 2});
    return <details key={row.id} className="rounded-card border border-line p-4">
      <summary className="cursor-pointer">{row.player1.join(" ")} · {row.player2.join(" ")} · {new Date(row.createdAt).toLocaleString("ru-RU")}</summary>
      <p>Флоп — {row.flop.join(" ")}</p>
      <p>Победа игрока 1 — {percent(row.player1Wins)}</p>
      <p>Победа игрока 2 — {percent(row.player2Wins)}</p>
      <p>Ничья — {percent(row.ties)}</p>
    </details>;
  }) : <p>Пока нет сохранённых раздач.</p>;
}

export default function HistoryPage() {
  return <section className="mx-auto max-w-3xl space-y-4"><h1 className="font-display text-3xl">Мои раздачи</h1>
    <Suspense fallback={<p>Загрузка…</p>}><History /></Suspense></section>;
}
