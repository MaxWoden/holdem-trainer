import { Suspense } from "react";
import { redirect } from "next/navigation";
import { authenticatedNestFetch } from "@/lib/nest-api";

import Link from "next/link";
import { SavedTable } from "@/components/poker/SavedTable";
import type { SavedDeal } from "@/lib/poker-history";

async function History() {
  const response = await authenticatedNestFetch("/poker/history");
  if (!response || response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Не удалось загрузить историю");
  const rows: SavedDeal[] = await response.json();
  if (!rows.length) return <div className="space-y-3"><p>Пока нет сохранённых раздач.</p>
    <Link className="text-gold underline" href="/poker-analysis">Разобрать первую раздачу</Link></div>;
  return rows.map(row => <Link key={row.id} href={`/history/${row.id}`} className="block rounded-card hover:ring-1 hover:ring-gold">
    <SavedTable deal={row} />
  </Link>);
}

export default function HistoryPage() {
  return <section className="mx-auto max-w-3xl space-y-4"><h1 className="font-display text-3xl">Мои раздачи</h1>
    <Suspense fallback={<p>Загрузка…</p>}><History /></Suspense></section>;
}
